package io.github.jkusa87art.filemanager;

import android.app.Activity;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.os.Bundle;
import android.provider.DocumentsContract;
import android.webkit.*;
import android.view.View;
import org.json.*;
import java.util.*;
import java.util.concurrent.*;
import java.io.*;
import java.security.MessageDigest;

public class MainActivity extends Activity {
 private WebView web;
 private final ExecutorService worker=Executors.newSingleThreadExecutor();
 private final Map<String,Doc> docs=new ConcurrentHashMap<>();
 private String pickRequest;
 private static final String HOME="file:///android_asset/index.html";
 private static final String DIR=DocumentsContract.Document.MIME_TYPE_DIR;
 private static class Doc {
  final Uri tree,uri; final String name,mime;
  Doc(Uri tree,Uri uri,String name,String mime){this.tree=tree;this.uri=uri;this.name=name;this.mime=mime;}
  boolean folder(){return DIR.equals(mime);}
 }
 @Override public void onCreate(Bundle b){
  super.onCreate(b);
  web=new WebView(this);setContentView(web);
  WebSettings s=web.getSettings();s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);s.setAllowFileAccess(false);s.setAllowContentAccess(false);s.setAllowFileAccessFromFileURLs(false);s.setAllowUniversalAccessFromFileURLs(false);s.setBlockNetworkLoads(true);
  web.setWebChromeClient(new WebChromeClient());
  web.setWebViewClient(new WebViewClient(){
   @Override public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest r){return true;}
   @Override public WebResourceResponse shouldInterceptRequest(WebView w,WebResourceRequest r){
    String u=r.getUrl().toString();
    if(u.equals(HOME)||u.equals("file:///android_asset/catalog.js")||u.equals("file:///android_asset/core.js")||u.equals("file:///android_asset/app.js")||u.equals("file:///android_asset/style.css"))return null;
    return new WebResourceResponse("text/plain","UTF-8",new ByteArrayInputStream(new byte[0]));
   }
  });
  web.addJavascriptInterface(new Bridge(),"AndroidFiles");web.loadUrl(HOME);
  if(android.os.Build.VERSION.SDK_INT>=33)getOnBackInvokedDispatcher().registerOnBackInvokedCallback(android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT,this::back);
 }
 private void reply(String id,boolean ok,Object value){
  runOnUiThread(()->{if(!isFinishing()&&!isDestroyed())web.evaluateJavascript("window.fileReply("+JSONObject.quote(id)+","+ok+","+JSONObject.wrap(value)+")",null);});
 }
 private void back(){web.evaluateJavascript("window.pakerBack()",r->{if(!"true".equals(r))finish();});}
 @Override public void onBackPressed(){back();}
 private String save(Doc d){String id=UUID.randomUUID().toString();docs.put(id,d);return id;}
 private Doc get(String id,boolean folder)throws IOException{Doc d=docs.get(id);if(d==null||d.folder()!=folder)throw new IOException("invalid handle");return d;}
 private JSONObject json(Doc d,long size,long date)throws JSONException{return new JSONObject().put("id",save(d)).put("name",d.name).put("kind",d.folder()?"folder":"file").put("size",size).put("modified",date);}
 private static boolean nameOk(String n){return n!=null&&!n.isEmpty()&&n.length()<=180&&n.equals(n.trim())&&!n.endsWith(".")&&!n.matches("(?i)^(con|prn|aux|nul|com[0-9¹²³]|lpt[0-9¹²³])(?:\\..*)?$")&&!n.matches("(?s).*[\\\\/:*?\"<>|\\x00-\\x1f].*");}
 private Doc root(Uri tree)throws Exception{
  Uri uri=DocumentsContract.buildDocumentUriUsingTree(tree,DocumentsContract.getTreeDocumentId(tree));
  try(Cursor c=getContentResolver().query(uri,new String[]{DocumentsContract.Document.COLUMN_DISPLAY_NAME,DocumentsContract.Document.COLUMN_MIME_TYPE},null,null,null)){
   if(c==null||!c.moveToFirst()||!DIR.equals(c.getString(1)))throw new IOException("invalid folder");
   return new Doc(tree,uri,c.getString(0),DIR);
  }
 }
 private JSONArray list(Doc d)throws Exception{
  Uri children=DocumentsContract.buildChildDocumentsUriUsingTree(d.tree,DocumentsContract.getDocumentId(d.uri));
  JSONArray entries=new JSONArray();
  String[] fields={DocumentsContract.Document.COLUMN_DOCUMENT_ID,DocumentsContract.Document.COLUMN_DISPLAY_NAME,DocumentsContract.Document.COLUMN_MIME_TYPE,DocumentsContract.Document.COLUMN_SIZE,DocumentsContract.Document.COLUMN_LAST_MODIFIED};
  try(Cursor c=getContentResolver().query(children,fields,null,null,null)){
   if(c==null)throw new IOException("unavailable folder");
   while(c.moveToNext()){Uri u=DocumentsContract.buildDocumentUriUsingTree(d.tree,c.getString(0));entries.put(json(new Doc(d.tree,u,c.getString(1),c.getString(2)),c.isNull(3)?-1:c.getLong(3),c.getLong(4)));}
  }
  return entries;
 }
 private void ensureFree(Doc folder,String name)throws Exception{
  if(!nameOk(name))throw new IOException("invalid name");
  JSONArray a=list(folder);for(int i=0;i<a.length();i++)if(name.equalsIgnoreCase(a.getJSONObject(i).getString("name")))throw new IOException("already exists");
 }
 private String displayName(Uri uri)throws IOException{
  try(Cursor c=getContentResolver().query(uri,new String[]{DocumentsContract.Document.COLUMN_DISPLAY_NAME},null,null,null)){
   if(c==null||!c.moveToFirst())throw new IOException("missing document");
   return c.getString(0);
  }
 }
 private byte[] digest(Uri uri)throws Exception{
  MessageDigest hash=MessageDigest.getInstance("SHA-256");
  try(InputStream in=getContentResolver().openInputStream(uri)){
   if(in==null)throw new IOException("stream unavailable");
   byte[] buf=new byte[65536];int n;while((n=in.read(buf))!=-1)hash.update(buf,0,n);
  }
  return hash.digest();
 }
 private long[] metadata(Doc d)throws IOException{
  String[] fields={DocumentsContract.Document.COLUMN_DISPLAY_NAME,DocumentsContract.Document.COLUMN_SIZE,DocumentsContract.Document.COLUMN_LAST_MODIFIED};
  try(Cursor c=getContentResolver().query(d.uri,fields,null,null,null)){
   if(c==null||!c.moveToFirst()||!d.name.equals(c.getString(0))||c.isNull(1)||c.isNull(2))throw new IOException("unknown or changed document");
   return new long[]{c.getLong(1),c.getLong(2)};
  }
 }
 private JSONObject preview(Doc d)throws Exception{
  String name=d.name.toLowerCase(Locale.ROOT);
  int limit=name.matches(".*\\.(txt|log|csv|tsv|md|json|xml|ini|cfg|yaml|yml|html|htm)")?262144:name.matches(".*\\.(png|jpg|jpeg)")?1048576:0;
  long[] before=metadata(d);if(limit==0||before[0]<0||before[0]>limit)throw new IOException("preview limit or type");
  ByteArrayOutputStream out=new ByteArrayOutputStream((int)before[0]);
  try(InputStream in=getContentResolver().openInputStream(d.uri)){
   if(in==null)throw new IOException("stream unavailable");
   byte[] buf=new byte[16384];int n;while((n=in.read(buf))!=-1){if(out.size()+n>before[0])throw new IOException("document changed");out.write(buf,0,n);}
  }
  if(out.size()!=before[0]||!Arrays.equals(before,metadata(d)))throw new IOException("document changed");
  return new JSONObject().put("bytes",out.size()).put("base64",android.util.Base64.encodeToString(out.toByteArray(),android.util.Base64.NO_WRAP));
 }
 private JSONObject hash(Doc d)throws Exception{
  long[] before=metadata(d);long limit=256L*1024*1024;
  if(before[0]<0||before[0]>limit)throw new IOException("hash limit");
  MessageDigest hash=MessageDigest.getInstance("SHA-256");long bytes=0;
  try(InputStream in=getContentResolver().openInputStream(d.uri)){
   if(in==null)throw new IOException("stream unavailable");
   byte[] buf=new byte[65536];int n;while((n=in.read(buf))!=-1){bytes+=n;if(bytes>limit||bytes>before[0])throw new IOException("changed document");hash.update(buf,0,n);}
  }
  if(bytes!=before[0]||!Arrays.equals(before,metadata(d)))throw new IOException("document changed");
  StringBuilder hex=new StringBuilder();for(byte b:hash.digest())hex.append(String.format(Locale.ROOT,"%02x",b&255));
  return new JSONObject().put("sha256",hex.toString()).put("bytes",bytes);
 }
 private JSONObject copy(Doc src,Doc dst)throws Exception{
  if(!src.name.equals(displayName(src.uri)))throw new IOException("source changed");
  ensureFree(dst,src.name);
  byte[] expected=digest(src.uri);
  ensureFree(dst,src.name);
  Uri out=DocumentsContract.createDocument(getContentResolver(),dst.uri,src.mime,src.name);
  if(out==null||out.equals(src.uri)||!src.name.equals(displayName(out)))throw new IOException("unexpected target; inspect destination");
  // No automatic cleanup of unverifiable paths; preserve original.
  try(InputStream in=getContentResolver().openInputStream(src.uri);OutputStream os=getContentResolver().openOutputStream(out,"w")){
   if(in==null||os==null)throw new IOException("stream unavailable");byte[] buf=new byte[65536];int n;while((n=in.read(buf))!=-1)os.write(buf,0,n);
  }
  if(!MessageDigest.isEqual(expected,digest(out))||!MessageDigest.isEqual(expected,digest(src.uri)))throw new IOException("copy unverified; inspect destination");
  return new JSONObject().put("status","success");
 }
 private String packRequest;
 private byte[] pendingPack;
 private static final Set<String> PACK_APPS=Collections.unmodifiableSet(new HashSet<>(Arrays.asList(
  "pdf-reader", "pdf-editor", "office", "print-to-pdf", "photo", "paker", "hardcheck", "battery-info", "wifi-scanner", "backup", "phone-backup", "recorder", "video", "radio"
 )));
 // Rebuild the exact wire format from known catalogue IDs. No supplied file names or URLs.
 private static byte[] validatePack(String args)throws Exception{
  JSONArray values=new JSONArray(args);
  if(values.length()!=1||!(values.get(0) instanceof String))throw new IOException();
  String payload=values.getString(0);
  JSONObject pack=new JSONObject(payload);
  JSONArray ids=pack.getJSONArray("apps");
  if(ids.length()==0||ids.length()>PACK_APPS.size())throw new IOException();
  Set<String> seen=new HashSet<>();
  StringBuilder clean=new StringBuilder("{\"format\":1,\"apps\":[");
  for(int i=0;i<ids.length();i++){
   Object value=ids.get(i);
   if(!(value instanceof String)||!PACK_APPS.contains(value)||!seen.add((String)value))throw new IOException();
   if(i>0)clean.append(',');
   clean.append(JSONObject.quote((String)value));
  }
  clean.append("]}");
  if(!payload.equals(clean.toString()))throw new IOException();
  return payload.getBytes(java.nio.charset.StandardCharsets.UTF_8);
 }
 private void choosePack(String id,String args){
  if(pickRequest!=null||packRequest!=null){reply(id,false,null);return;}
  try{
   byte[] verified=validatePack(args);
   Intent create=new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
     .setType("application/json").putExtra(Intent.EXTRA_LOCAL_ONLY,true).putExtra(Intent.EXTRA_TITLE,"Paker.pakerpack.json");
   pendingPack=verified;packRequest=id;
   startActivityForResult(create,2);
  }catch(Exception e){packRequest=null;pendingPack=null;reply(id,false,null);}
 }
 private void finishPack(int result,Intent data){
  final String id=packRequest;final byte[] bytes=pendingPack;packRequest=null;pendingPack=null;
  if(id==null||bytes==null)return;
  if(result==RESULT_CANCELED){reply(id,true,JSONObject.NULL);return;}
  final Uri dest=data==null?null:data.getData();
  if(result!=RESULT_OK||dest==null||!"content".equals(dest.getScheme())){reply(id,false,null);return;}
  worker.submit(()->{try{
   // DocumentsUI may add a numeric suffix before .json for a duplicate.
   if(!displayName(dest).toLowerCase(Locale.ROOT).matches(".+\\.pakerpack(?: ?\\([0-9]+\\))?\\.json"))throw new IOException();
   try(OutputStream os=getContentResolver().openOutputStream(dest,"w")){
    if(os==null)throw new IOException();
    os.write(bytes);
   }
   try(InputStream in=getContentResolver().openInputStream(dest)){
    if(in==null)throw new IOException();
    for(byte b:bytes)if(in.read()!=(b&255))throw new IOException();
    if(in.read()!=-1)throw new IOException();
   }
   reply(id,true,new JSONObject().put("status","saved"));
  }catch(Exception e){reply(id,false,null);}});
 }
 private class Bridge {
  @JavascriptInterface public void request(String id,String method,String args){
   if(id==null||!id.matches("[0-9]{1,12}")||args==null||args.length()>4096)return;
   if("savePack".equals(method)){runOnUiThread(()->choosePack(id,args));return;}
   if("pick".equals(method)){runOnUiThread(()->{if(pickRequest!=null||packRequest!=null){reply(id,false,null);return;}pickRequest=id;try{Intent i=new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE);i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION|Intent.FLAG_GRANT_WRITE_URI_PERMISSION);startActivityForResult(i,1);}catch(Exception e){pickRequest=null;reply(id,false,null);}});return;}
   worker.submit(()->{try{
    JSONArray a=new JSONArray(args);Object result;
    switch(method){
     case "list": if(a.length()!=1)throw new IOException();result=list(get(a.getString(0),true));break;
     case "mkdir": if(a.length()!=2)throw new IOException();Doc d=get(a.getString(0),true);String n=a.getString(1);ensureFree(d,n);if(DocumentsContract.createDocument(getContentResolver(),d.uri,DIR,n)==null)throw new IOException();result=true;break;
     case "preview": if(a.length()!=1)throw new IOException();result=preview(get(a.getString(0),false));break;
     case "hash": if(a.length()!=1)throw new IOException();result=hash(get(a.getString(0),false));break;
     case "copy": if(a.length()!=2)throw new IOException();result=copy(get(a.getString(0),false),get(a.getString(1),true));break;
     default: throw new IOException("unknown action");
    }reply(id,true,result);
   }catch(Exception e){reply(id,false,null);}});
  }
 }
 @Override protected void onActivityResult(int request,int result,Intent data){
  super.onActivityResult(request,result,data);
  if(request==2){finishPack(result,data);return;}
  if(request!=1||pickRequest==null)return;String id=pickRequest;pickRequest=null;
  if(result!=RESULT_OK||data==null||data.getData()==null){reply(id,true,JSONObject.NULL);return;}
  Uri tree=data.getData();worker.submit(()->{try{reply(id,true,json(root(tree),0,0));}catch(Exception e){reply(id,false,null);}});
 }
 @Override protected void onDestroy(){packRequest=null;pendingPack=null;worker.shutdownNow();web.removeJavascriptInterface("AndroidFiles");web.destroy();super.onDestroy();}
}
