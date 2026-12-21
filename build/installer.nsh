; Run the setup again on a PC that already has Capri: it repairs it (files put back, shortcuts remade).
; Her settings, keys and memory live in the user's data folder and are never touched.
; (plain ASCII on purpose: the NSIS compiler reads this file as it is)
!macro customInit
  IfFileExists "$LOCALAPPDATA\Programs\Capri\Capri.exe" 0 capri_fresh
    MessageBox MB_YESNO|MB_ICONQUESTION "Capri est deja installe sur ce PC.$\r$\n$\r$\nReparer l'installation ? Tes reglages et ta memoire sont conserves.$\r$\n$\r$\n(Capri is already installed. Repair it? Your settings are kept.)" /SD IDYES IDYES capri_fresh
    Quit
  capri_fresh:
!macroend
