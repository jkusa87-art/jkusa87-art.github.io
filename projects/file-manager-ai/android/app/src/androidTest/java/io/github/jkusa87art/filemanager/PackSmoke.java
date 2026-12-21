package io.github.jkusa87art.filemanager;

import android.app.Activity;
import android.app.Instrumentation;
import android.app.UiAutomation;
import android.content.Intent;
import android.os.Bundle;
import android.os.SystemClock;
import android.view.ViewGroup;
import android.view.accessibility.AccessibilityNodeInfo;
import android.webkit.WebView;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;

// Debug instrumentation only. Uses the actual WebView, bridge and system document picker.
public final class PackSmoke extends Instrumentation {
 private WebView web;
 private boolean initialLoad=true;
 @Override public void onCreate(Bundle args) {super.onCreate(args); start();}
 private String js(String expression) throws Exception {
  CountDownLatch done=new CountDownLatch(1);
  AtomicReference<String> result=new AtomicReference<>();
  runOnMainSync(()->web.evaluateJavascript(expression,value->{result.set(value);done.countDown();}));
  if(!done.await(initialLoad?35:8,TimeUnit.SECONDS))throw new AssertionError("WebView timeout: "+expression);
  return result.get();
 }
 private void expect(String expression) throws Exception {
  long until=SystemClock.uptimeMillis()+30000;
  while(SystemClock.uptimeMillis()<until){
   if("true".equals(js(expression)))return;
   SystemClock.sleep(300);
  }
  throw new AssertionError("Missing state: "+expression+" / "+js("document.body.innerText.slice(0,320)"));
 }
 private void click(String id)throws Exception{js("document.getElementById('"+id+"').click()");}
 private void saveDocument() {
  UiAutomation ui=getUiAutomation();
  long until=SystemClock.uptimeMillis()+30000;
  while(SystemClock.uptimeMillis()<until){
   AccessibilityNodeInfo root=ui.getRootInActiveWindow();
   if(root!=null && String.valueOf(root.getPackageName()).endsWith(".documentsui")){
    for(AccessibilityNodeInfo button:root.findAccessibilityNodeInfosByText("Save")){
     if(button.isEnabled()&&button.isClickable()&&"Save".equalsIgnoreCase(String.valueOf(button.getText()))
       &&button.performAction(AccessibilityNodeInfo.ACTION_CLICK))return;
    }
   }
   SystemClock.sleep(350);
  }
  throw new AssertionError("System save button missing");
 }
 @Override public void onStart(){
  Bundle out=new Bundle();
  try{
   Intent start=new Intent(getTargetContext(),MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
   Activity activity=startActivitySync(start);
   runOnMainSync(()->web=(WebView)((ViewGroup)activity.findViewById(android.R.id.content)).getChildAt(0));
   expect("document.readyState==='complete' && typeof window.pakerBack==='function' && !!document.getElementById('packOpen').textContent");
   initialLoad=false;
   expect("document.getElementById('taskLearning').getAttribute('aria-pressed')==='false'");
   click("ai");click("packOpen");
   expect("document.getElementById('packDialog').open && document.getElementById('packSave').disabled");
   expect("window.pakerBack() && !document.getElementById('packDialog').open");
   click("packOpen");
   expect("!!document.querySelector('#packList input[value=office]') && !document.querySelector('#packList input[value=partition-tools]')");
   js("document.querySelector('#packList input[value=office]').click()");
   click("packSave");expect("document.getElementById('actionDialog').open");click("approve");
   saveDocument();
   expect("document.getElementById('packStatus').textContent==='Pack saved.'");
   expect("!JSON.stringify(localStorage).includes('office')");
   out.putString("result","PACK_SMOKE_PASS");
   finish(Activity.RESULT_OK,out);
  }catch(Throwable failure){
   out.putString("failure",android.util.Log.getStackTraceString(failure));
   finish(Activity.RESULT_CANCELED,out);
  }
 }
}
