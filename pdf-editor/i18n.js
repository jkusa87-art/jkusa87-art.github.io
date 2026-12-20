// PDF Editor by Paker – teksty interfejsu (14 języków)
import { CODES, MORE } from "./i18n-more.js";

export const NAMES = { pl: "Polski", en: "English", de: "Deutsch", fr: "Français", es: "Español", it: "Italiano", pt: "Português", nl: "Nederlands", cs: "Čeština", sk: "Slovenčina", uk: "Українська", ru: "Русский", tr: "Türkçe", zh: "中文" };

const T = {
  pl: {
    toolbarPos: "Położenie paska narzędzi",
    barTop: "U góry",
    barRight: "Z prawej strony",
    barToRight: "Przenieś pasek na prawą stronę",
    barToTop: "Przenieś pasek na górę",
    appName: "Edytor PDF by Paker", appShort: "Edytor PDF",
    open: "Otwórz", openTip: "Otwórz plik PDF (Ctrl+O)", save: "Zapisz", saveTip: "Zapisz (Ctrl+S)", saveAs: "Zapisz jako…",
    add: "Dodaj pliki", addTip: "Dołącz inne pliki PDF lub zdjęcia", addMenu: "Dodaj pliki PDF lub zdjęcia…", share: "Udostępnij",
    undo: "Cofnij (Ctrl+Z)", redo: "Ponów (Ctrl+Y)", smaller: "Mniejsze miniatury", bigger: "Większe miniatury", modeSelect: "Wskaźnik", modeSelectTip: "Zaznaczaj, przesuwaj i usuwaj teksty, obrazy i prostokąty (także te, które już są w pliku)",
    modeText: "Tekst", modeTextTip: "Kliknij w pustym miejscu, aby dopisać tekst, albo w istniejącym tekście, aby go zmienić",
    pRotate: "Obróć o 90°", pAngle: "Kąt obrotu (°)", pFill: "Wypełnienie (kliknij: sam kontur)", pOutline: "Sam kontur (kliknij: wypełnij)",
    zoomOut: "Pomniejsz (Ctrl + kółko)", zoomIn: "Powiększ (Ctrl + kółko)", zoomFit: "Dopasuj do okna (Ctrl+0)",
    modeMark: "Zakreśl", modeMarkTip: "Zakreślanie, podkreślanie i przekreślanie tekstu – przeciągnij po tekście", modePen: "Pisak", modePenTip: "Rysowanie odręczne", modeForm: "Formularz", modeFormTip: "Wypełnianie pól formularza PDF", modeSign: "Podpis", modeSignTip: "Narysuj podpis i wstaw go na stronę",
    pMarkHl: "Zakreślacz", pMarkUl: "Podkreślenie", pMarkSt: "Przekreślenie", pWidth: "Grubość",
    signTitle: "Twój podpis", signHint: "Narysuj podpis myszką, palcem lub rysikiem.", signClear: "Wyczyść", signOk: "Wstaw",
    formNone: "Ta strona nie ma pól formularza. Możesz dodać tekst narzędziem „Tekst”.",
    modeRect: "Kształty", modeRectTip: "Prostokąt, elipsa, linia i strzałka: zakreślacz, zamalowanie, zaczernienie, ramka", modeImage: "Obraz", modeOcr: "OCR", modeOcrAll: "OCR wszystko", modeOcrAllTip: "Rozpoznaj tekst na wszystkich stronach będących obrazem (strony z tekstem są pomijane)", ocrPage: "Strona {i} z {n}:", ocrDoneAll: "Rozpoznano tekst na {p} stronach ({n} akapitów). Kliknij napis, żeby go edytować.", modeOcrTip: "Rozpoznaj tekst na stronie będącej obrazem (np. wydruk z Microsoft Print to PDF), żeby można go było edytować", ocrBusy: "Rozpoznawanie tekstu…", ocrDone: "Rozpoznano tekst ({n} akapitów). Kliknij napis, żeby go edytować.", ocrNone: "Nie znaleziono tekstu na tej stronie.", ocrFail: "Nie udało się rozpoznać tekstu.", ocrRot: "Najpierw obróć stronę do pionu (rozpoznawanie działa na stronach bez obrotu).", ocrHint: "Ta strona nie zawiera tekstu, tylko obraz. Użyj przycisku OCR, żeby rozpoznać tekst.", modeImageTip: "Wstaw obraz (logo, podpis, zdjęcie) na stronę",
    pFont: "Czcionka", pSans: "Bezszeryfowa", pSerif: "Szeryfowa", pMono: "Stałej szerokości", pCalibri: "Calibri (Carlito)", pCambria: "Cambria (Caladea)", pSize: "Rozmiar", pBold: "Pogrubienie", pItalic: "Kursywa", pColor: "Kolor",
    pDelete: "Usuń (Delete)", pHighlight: "Zakreślacz", pWhite: "Biały (tylko zasłania; nie usuwa danych)", pBlack: "Czarny (tylko zasłania; nie usuwa danych)", pKeepAspect: "Obraz zachowuje proporcje",
    editNewText: "Wpisz tekst", editHintCover: "Stary tekst jest przy zapisie usuwany z treści strony. Gdy czcionki nie da się odczytać (lub tekst jest w obiekcie formularza), zostaje tylko ukryty i może dać się skopiować.",
    imgPickFail: "Nie udało się wczytać obrazu.",
    thumbSize: "Rozmiar miniatur", viewGridTip: "Pokaż wszystkie strony jako siatkę", viewPageTip: "Pokaż dużą stronę", prevPage: "Poprzednia strona", nextPage: "Następna strona",
    more: "Więcej", close: "Zamknij", prevPage: "Poprzednia strona", nextPage: "Następna strona",
    selectAllTip: "Zaznacz wszystkie strony (Ctrl+A)", selectAllShort: "Wszystkie",
    rotLTip: "Obróć w lewo", rotLShort: "W lewo", rotRTip: "Obróć w prawo (R)", rotRShort: "W prawo",
    deleteTip: "Usuń strony (Delete)", deleteShort: "Usuń", duplicateTip: "Powiel strony (Ctrl+D)", duplicateShort: "Powiel",
    blankTip: "Wstaw pustą stronę", blankShort: "Pusta", extractTip: "Zapisz zaznaczone strony jako nowy PDF", extractShort: "Wytnij",
    splitTip: "Podziel dokument na kilka plików", splitShort: "Podziel", imagesTip: "Zapisz strony jako obrazy JPG/PNG", imagesShort: "Obrazy",
    imagesSel: "Zapisz jako obraz", numbersTip: "Dodaj numery stron", numbersShort: "Numery", watermarkTip: "Dodaj znak wodny", watermarkShort: "Znak wodny",
    compressTip: "Zmniejsz rozmiar pliku", compressShort: "Zmniejsz", passwordTip: "Hasło do pliku", passwordShort: "Hasło",
    preview: "Podgląd strony",
    selInfo: "Zaznaczone: {n}", selClear: "Odznacz",
    gridHint: "Przeciągnij strony, aby zmienić kolejność. Kliknij, aby zaznaczyć (Ctrl/Shift – kilka). Dwuklik – podgląd.",
    gridHintTouch: "Dotknij, aby zaznaczyć. Przytrzymaj i przeciągnij, aby przestawić stronę.",
    tagline: "przerobi każdy PDF",
    openPdf: "Otwórz plik PDF", dropHint: "albo przeciągnij pliki PDF i zdjęcia w to okno", dropHere: "Upuść pliki PDF lub zdjęcia",
    feat1: "Obracaj, usuwaj i przestawiaj strony", feat2: "Łącz pliki i dziel PDF na części", feat3: "Zdjęcia → PDF i PDF → JPG",
    feat4: "Numery stron i znak wodny", feat5: "Zmniejszanie rozmiaru pliku", feat6: "Hasło do PDF – dodaj lub usuń",
    recent: "Ostatnio otwierane", loading: "Wczytywanie…", working: "Pracuję… {p}%",
    showMore: "Pokaż więcej", showLess: "Pokaż mniej",
    properties: "Właściwości dokumentu", closeDoc: "Zamknij dokument", openInReader: "Otwórz w PDF Reader",
    settings: "Ustawienia", about: "O programie",
    pwdTitle: "Dokument chroniony hasłem", pwdAsk: "Wpisz hasło, aby otworzyć „{n}”.", pwdWrong: "Nieprawidłowe hasło. Spróbuj ponownie.",
    cancel: "Anuluj", ok: "OK", yes: "Tak", no: "Nie", apply: "Zastosuj",
    splitTitle: "Podziel dokument", splitText: "Powstanie kilka plików PDF. Wybierz, jak podzielić strony:",
    splitEach: "Każda strona osobno", splitEvery: "Co", splitEveryPages: "stron(y)", splitRanges: "Według zakresów stron:",
    splitGo: "Podziel i zapisz", splitWillMake: "Powstanie plików: {n}", splitBad: "Nieprawidłowy zakres stron (dokument ma {n} stron).",
    imagesTitle: "Zapisz strony jako obrazy", imgFormat: "Format", imgQuality: "Jakość",
    dpi96: "Ekran (96 DPI, małe pliki)", dpi150: "Dobra (150 DPI)", dpi300: "Do druku (300 DPI)",
    pagesWhich: "Strony", pagesAll: "Wszystkie strony", pagesSel: "Tylko zaznaczone", imagesGo: "Zapisz obrazy",
    numbersTitle: "Numery stron", numPos: "Położenie", posBC: "Na dole, na środku", posBR: "Na dole, po prawej", posBL: "Na dole, po lewej",
    posTC: "Na górze, na środku", posTR: "Na górze, po prawej", posTL: "Na górze, po lewej",
    numFormat: "Wygląd", fmtWord: "Strona 1 z 10", numStart: "Zacznij od", numSize: "Wielkość", numSkipFirst: "Bez numeru na pierwszej stronie (okładka)",
    pageWord: "Strona {n} z {t}",
    watermarkTitle: "Znak wodny", wmText: "Tekst", wmDefault: "KOPIA", wmSize: "Wielkość", wmOpacity: "Przezroczystość", wmAngle: "Kierunek",
    angleDiag: "Ukośnie", angleFlat: "Poziomo", wmColor: "Kolor",
    compressTitle: "Zmniejsz rozmiar pliku", compressText: "Program zmniejsza zdjęcia i skany w dokumencie. Tekst zostaje ostry.",
    cmpLight: "Lekko", cmpLightText: "Prawie bez utraty jakości", cmpMedium: "Zalecane", cmpMediumText: "Dobra jakość, wyraźnie mniejszy plik",
    cmpStrong: "Mocno", cmpStrongText: "Najmniejszy plik, np. do wysłania mailem", compressGo: "Zmniejsz",
    compressDone: "Rozmiar: {a} → {b}. Zapisz plik, aby zachować zmiany.", compressNone: "Nie udało się zmniejszyć pliku – nie ma w nim zdjęć do zmniejszenia.",
    setPwdTitle: "Hasło do pliku", pwdStateNone: "Plik nie ma hasła. Ustaw hasło, które trzeba będzie wpisać, aby go otworzyć.",
    pwdStateSet: "Plik będzie zapisany z hasłem. Możesz je zmienić albo usunąć.",
    newPwd: "Nowe hasło", newPwd2: "Powtórz hasło", pwdShow: "Pokaż hasło", pwdSet: "Ustaw hasło", pwdRemove: "Usuń hasło",
    pwdNote: "Zapamiętaj hasło – bez niego nie da się otworzyć pliku. Hasło zostanie dodane przy zapisie.",
    pwdMismatch: "Hasła nie są takie same.", pwdEmpty: "Wpisz hasło.", pwdWillSet: "Hasło zostanie dodane przy zapisie.",
    pwdWillRemove: "Plik zostanie zapisany bez hasła.",
    propTitle: "Tytuł", propAuthor: "Autor", propSubject: "Temat", propKeywords: "Słowa kluczowe",
    propFile: "Plik", propPages: "Liczba stron", propSize: "Rozmiar", propPath: "Lokalizacja", propFiles: "Połączone pliki",
    language: "Język", langAuto: "Jak w systemie", theme: "Motyw", themeAuto: "Jak w systemie", themeLight: "Jasny", themeDark: "Ciemny",
    imagePage: "Zdjęcia dodawane jako strony", imgA4: "Na stronie A4", imgFit: "Strona w rozmiarze zdjęcia",
    aboutText: "Darmowy edytor plików PDF z rodziny programów Paker. Obraca, usuwa i przestawia strony, łączy i dzieli pliki, zamienia zdjęcia na PDF i PDF na obrazy, dodaje numery stron, znak wodny i hasło, zmniejsza rozmiar plików. Wszystko na Twoim urządzeniu – bez wysyłania plików do internetu.",
    aboutLicense: "Licencja GNU GPL v3. Silniki PDF: pdf.js (Mozilla, Apache 2.0) i pdf-lib (MIT).",
    version: "Wersja {v}",
    saved: "Zapisano: {n}", savedFiles: "Zapisano plików: {n}", saveFailed: "Nie udało się zapisać: {e}",
    unsavedTitle: "Niezapisane zmiany", unsavedText: "Dokument „{n}” ma niezapisane zmiany. Zapisać je?",
    saveBtn: "Zapisz", discard: "Nie zapisuj",
    openFailed: "Nie udało się otworzyć „{n}”. Plik może być uszkodzony albo to nie jest PDF ani zdjęcie.",
    added: "Dodano stron: {n}", deleted: "Usunięto stron: {n}", cantDeleteAll: "Nie można usunąć wszystkich stron. Zostaw choć jedną.",
    nothingSelected: "Najpierw zaznacz strony (kliknij miniaturę).",
    newName: "{n} – strony {p}", splitName: "{n} – część {p}",
    page: "Strona", pageOf: "Strona {n} z {t}",
    updateTitle: "Nowa wersja: {v}", updateText: "Masz wersję {c}. Nowa wersja jest gotowa do pobrania.", later: "Później", download: "Pobierz",
    updateNow: "Zaktualizuj", skipVersion: "Pomiń tę wersję", updDownloading: "Pobieranie… {p}%", updCancel: "Przerwij",
    updInstalling: "Instalowanie… Program uruchomi się ponownie.", updHanded: "Gotowe – dokończ instalację w oknie systemu.",
    updPermission: "Włącz „Zezwalaj z tego źródła” dla aplikacji „Edytor PDF by Paker”, wróć i kliknij „Zaktualizuj” jeszcze raz.",
    updError: "Nie udało się pobrać aktualizacji: {e}", upToDate: "Masz najnowszą wersję ({v}).", upToDateStore: "Aktualizacje instaluje sklep z aplikacjami.",
    updFailed: "Nie udało się sprawdzić aktualizacji (brak internetu?).", updChecking: "Sprawdzanie aktualizacji…",
    checkUpdate: "Sprawdź aktualizacje", autoUpdate: "Automatycznie sprawdzaj aktualizacje",
    github: "Strona programu", feedback: "Wyślij opinię / zgłoś błąd",
    readerMissing: "Do czytania, podpisywania i wypełniania formularzy służy darmowy „Czytnik PDF by Paker”. Otworzyć stronę pobierania?",
  },
  en: {
    toolbarPos: "Toolbar position",
    barTop: "At the top",
    barRight: "On the right",
    barToRight: "Move the toolbar to the right",
    barToTop: "Move the toolbar to the top",
    appName: "PDF Editor by Paker", appShort: "PDF Editor",
    open: "Open", openTip: "Open a PDF file (Ctrl+O)", save: "Save", saveTip: "Save (Ctrl+S)", saveAs: "Save as…",
    add: "Add files", addTip: "Append other PDF files or pictures", addMenu: "Add PDF files or pictures…", share: "Share",
    undo: "Undo (Ctrl+Z)", redo: "Redo (Ctrl+Y)", smaller: "Smaller thumbnails", bigger: "Bigger thumbnails", modeSelect: "Pointer", modeSelectTip: "Select, move and delete texts, pictures and rectangles (including those already in the file)",
    modeText: "Text", modeTextTip: "Click an empty spot to add text, or click existing text to change it",
    pRotate: "Rotate 90°", pAngle: "Rotation (°)", pFill: "Filled (click: outline only)", pOutline: "Outline only (click: fill)",
    zoomOut: "Zoom out (Ctrl + wheel)", zoomIn: "Zoom in (Ctrl + wheel)", zoomFit: "Fit to window (Ctrl+0)",
    modeMark: "Mark up", modeMarkTip: "Highlight, underline or strike out text – drag across it", modePen: "Pen", modePenTip: "Freehand drawing", modeForm: "Form", modeFormTip: "Fill in PDF form fields", modeSign: "Sign", modeSignTip: "Draw your signature and place it on the page",
    pMarkHl: "Highlight", pMarkUl: "Underline", pMarkSt: "Strikethrough", pWidth: "Width",
    signTitle: "Your signature", signHint: "Draw your signature with a mouse, finger or stylus.", signClear: "Clear", signOk: "Insert",
    formNone: "This page has no form fields. You can add text with the Text tool.",
    modeRect: "Shapes", modeRectTip: "Rectangle, ellipse, line and arrow: highlighter, white-out, black box, frame", modeImage: "Picture", modeOcr: "OCR", modeOcrAll: "OCR all", modeOcrAllTip: "Recognise text on every page that is an image (pages with text are skipped)", ocrPage: "Page {i} of {n}:", ocrDoneAll: "Text recognised on {p} pages ({n} paragraphs). Click a line to edit it.", modeOcrTip: "Recognise text on a page that is an image (e.g. a Microsoft Print to PDF output) so it can be edited", ocrBusy: "Recognising text…", ocrDone: "Text recognised ({n} paragraphs). Click a line to edit it.", ocrNone: "No text found on this page.", ocrFail: "Text recognition failed.", ocrRot: "Rotate the page upright first (recognition works on unrotated pages).", ocrHint: "This page has no text, only an image. Use the OCR button to recognise the text.", modeImageTip: "Insert a picture (logo, signature, photo) on the page",
    pFont: "Font", pSans: "Sans-serif", pSerif: "Serif", pMono: "Monospace", pCalibri: "Calibri (Carlito)", pCambria: "Cambria (Caladea)", pSize: "Size", pBold: "Bold", pItalic: "Italic", pColor: "Colour",
    pDelete: "Delete (Delete key)", pHighlight: "Highlighter", pWhite: "White (visual cover only; data remains)", pBlack: "Black (visual cover only; data remains)", pKeepAspect: "Picture keeps its proportions",
    editNewText: "Type text", editHintCover: "On save the old text is removed from the page content. If its font cannot be read (or it sits in a form object) it is only hidden and may still be copyable.",
    imgPickFail: "Could not load the picture.",
    thumbSize: "Thumbnail size", viewGridTip: "Show all pages as a grid", viewPageTip: "Show the large page", prevPage: "Previous page", nextPage: "Next page",
    more: "More", close: "Close", prevPage: "Previous page", nextPage: "Next page",
    selectAllTip: "Select all pages (Ctrl+A)", selectAllShort: "All",
    rotLTip: "Rotate left", rotLShort: "Left", rotRTip: "Rotate right (R)", rotRShort: "Right",
    deleteTip: "Delete pages (Delete)", deleteShort: "Delete", duplicateTip: "Duplicate pages (Ctrl+D)", duplicateShort: "Duplicate",
    blankTip: "Insert a blank page", blankShort: "Blank", extractTip: "Save the selected pages as a new PDF", extractShort: "Extract",
    splitTip: "Split the document into several files", splitShort: "Split", imagesTip: "Save pages as JPG/PNG pictures", imagesShort: "Pictures",
    imagesSel: "Save as picture", numbersTip: "Add page numbers", numbersShort: "Numbers", watermarkTip: "Add a watermark", watermarkShort: "Watermark",
    compressTip: "Reduce the file size", compressShort: "Compress", passwordTip: "File password", passwordShort: "Password",
    preview: "Page preview",
    selInfo: "Selected: {n}", selClear: "Clear",
    gridHint: "Drag pages to reorder them. Click to select (Ctrl/Shift for several). Double-click to preview.",
    gridHintTouch: "Tap to select. Touch and hold, then drag to move a page.",
    tagline: "reworks every PDF",
    openPdf: "Open a PDF file", dropHint: "or drag PDF files and pictures into this window", dropHere: "Drop PDF files or pictures",
    feat1: "Rotate, delete and reorder pages", feat2: "Merge files and split PDFs", feat3: "Pictures → PDF and PDF → JPG",
    feat4: "Page numbers and watermarks", feat5: "Reduce the file size", feat6: "PDF password – add or remove",
    recent: "Recent files", loading: "Loading…", working: "Working… {p}%",
    showMore: "Show more", showLess: "Show less",
    properties: "Document properties", closeDoc: "Close document", openInReader: "Open in PDF Reader",
    settings: "Settings", about: "About",
    pwdTitle: "Password-protected document", pwdAsk: "Enter the password to open “{n}”.", pwdWrong: "Wrong password. Please try again.",
    cancel: "Cancel", ok: "OK", yes: "Yes", no: "No", apply: "Apply",
    splitTitle: "Split the document", splitText: "This creates several PDF files. Choose how to split the pages:",
    splitEach: "Every page separately", splitEvery: "Every", splitEveryPages: "page(s)", splitRanges: "By page ranges:",
    splitGo: "Split and save", splitWillMake: "Files to create: {n}", splitBad: "Invalid page range (the document has {n} pages).",
    imagesTitle: "Save pages as pictures", imgFormat: "Format", imgQuality: "Quality",
    dpi96: "Screen (96 DPI, small files)", dpi150: "Good (150 DPI)", dpi300: "Print (300 DPI)",
    pagesWhich: "Pages", pagesAll: "All pages", pagesSel: "Selected only", imagesGo: "Save pictures",
    numbersTitle: "Page numbers", numPos: "Position", posBC: "Bottom centre", posBR: "Bottom right", posBL: "Bottom left",
    posTC: "Top centre", posTR: "Top right", posTL: "Top left",
    numFormat: "Style", fmtWord: "Page 1 of 10", numStart: "Start at", numSize: "Size", numSkipFirst: "No number on the first page (cover)",
    pageWord: "Page {n} of {t}",
    watermarkTitle: "Watermark", wmText: "Text", wmDefault: "COPY", wmSize: "Size", wmOpacity: "Opacity", wmAngle: "Direction",
    angleDiag: "Diagonal", angleFlat: "Horizontal", wmColor: "Colour",
    compressTitle: "Reduce the file size", compressText: "The program shrinks photos and scans in the document. Text stays sharp.",
    cmpLight: "Light", cmpLightText: "Almost no quality loss", cmpMedium: "Recommended", cmpMediumText: "Good quality, much smaller file",
    cmpStrong: "Strong", cmpStrongText: "Smallest file, e.g. for e-mail", compressGo: "Compress",
    compressDone: "Size: {a} → {b}. Save the file to keep the changes.", compressNone: "Could not reduce the file – it has no pictures to shrink.",
    setPwdTitle: "File password", pwdStateNone: "The file has no password. Set a password that will be needed to open it.",
    pwdStateSet: "The file will be saved with a password. You can change or remove it.",
    newPwd: "New password", newPwd2: "Repeat password", pwdShow: "Show password", pwdSet: "Set password", pwdRemove: "Remove password",
    pwdNote: "Remember the password – without it the file cannot be opened. The password is added when you save.",
    pwdMismatch: "The passwords do not match.", pwdEmpty: "Enter a password.", pwdWillSet: "The password will be added when you save.",
    pwdWillRemove: "The file will be saved without a password.",
    propTitle: "Title", propAuthor: "Author", propSubject: "Subject", propKeywords: "Keywords",
    propFile: "File", propPages: "Pages", propSize: "Size", propPath: "Location", propFiles: "Combined files",
    language: "Language", langAuto: "System default", theme: "Theme", themeAuto: "System default", themeLight: "Light", themeDark: "Dark",
    imagePage: "Pictures added as pages", imgA4: "On an A4 page", imgFit: "Page the size of the picture",
    aboutText: "A free PDF editor from the Paker family of programs. It rotates, deletes and reorders pages, merges and splits files, turns pictures into PDFs and PDFs into pictures, adds page numbers, watermarks and passwords, and reduces file size. Everything stays on your device – no uploading files to the internet.",
    aboutLicense: "GNU GPL v3 licence. PDF engines: pdf.js (Mozilla, Apache 2.0) and pdf-lib (MIT).",
    version: "Version {v}",
    saved: "Saved: {n}", savedFiles: "Files saved: {n}", saveFailed: "Could not save: {e}",
    unsavedTitle: "Unsaved changes", unsavedText: "“{n}” has unsaved changes. Save them?",
    saveBtn: "Save", discard: "Don't save",
    openFailed: "Could not open “{n}”. The file may be damaged or it is not a PDF or a picture.",
    added: "Pages added: {n}", deleted: "Pages deleted: {n}", cantDeleteAll: "You cannot delete every page. Keep at least one.",
    nothingSelected: "Select some pages first (click a thumbnail).",
    newName: "{n} – pages {p}", splitName: "{n} – part {p}",
    page: "Page", pageOf: "Page {n} of {t}",
    updateTitle: "New version: {v}", updateText: "You have version {c}. The new version is ready to download.", later: "Later", download: "Download",
    updateNow: "Update", skipVersion: "Skip this version", updDownloading: "Downloading… {p}%", updCancel: "Cancel",
    updInstalling: "Installing… The program will restart.", updHanded: "Done – finish the installation in the system window.",
    updPermission: "Turn on “Allow from this source” for PDF Editor by Paker, come back and tap “Update” again.",
    updError: "Could not download the update: {e}", upToDate: "You have the latest version ({v}).", upToDateStore: "Updates are installed by the app store.",
    updFailed: "Could not check for updates (no internet?).", updChecking: "Checking for updates…",
    checkUpdate: "Check for updates", autoUpdate: "Check for updates automatically",
    github: "Program website", feedback: "Send feedback / report a bug",
    readerMissing: "Reading, signing and filling in forms is done by the free “PDF Reader by Paker”. Open the download page?",
  },
};

CODES.forEach((c, i) => { T[c] = Object.fromEntries(Object.entries(MORE).map(([k, v]) => [k, v[i]])); });

let lang = "pl";

// Język: wybrany ręcznie, inaczej systemowy, a gdy go nie ma na liście – angielski.
export function detectLang(setting) {
  if (NAMES[setting]) return setting;
  const list = navigator.languages?.length ? navigator.languages : [navigator.language || "en"];
  for (const tag of list) {
    const c = String(tag).toLowerCase().split(/[-_]/)[0];
    if (NAMES[c]) return c;
  }
  return "en";
}

export function setLang(l) {
  lang = T[l] ? l : "en";
  document.documentElement.lang = lang;
}

export function getLang() { return lang; }

export function t(key, args) {
  let s = T[lang][key] ?? T.en[key] ?? key;
  if (args) for (const [k, v] of Object.entries(args)) s = s.replaceAll(`{${k}}`, v);
  return s;
}

export function translatePage(root = document) {
  for (const el of root.querySelectorAll("[data-l]")) el.textContent = t(el.dataset.l);
  for (const el of root.querySelectorAll("[data-t]")) {
    el.title = t(el.dataset.t);
    el.setAttribute("aria-label", t(el.dataset.t));
  }
}
