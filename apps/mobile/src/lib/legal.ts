// ΑΝΤΙΓΡΑΦΟ του apps/web/src/lib/legal.ts — κάθε αλλαγή στα νομικά κείμενα
// γίνεται ΚΑΙ στα δύο αρχεία, ώστε web και εφαρμογή να λένε ακριβώς το ίδιο.
/**
 * Νομικά κείμενα — Πολιτική Απορρήτου και Όροι Χρήσης.
 *
 * ΓΙΑΤΙ ΞΕΧΩΡΙΣΤΟ ΑΡΧΕΙΟ
 *   Τα νομικά κείμενα είναι μακροσκελή, αλλάζουν σπάνια και με διαφορετική
 *   διαδικασία από τα labels της διεπαφής. Ανακατεμένα στο i18n.ts κάνουν
 *   το αρχείο δυσδιάχειρο και αυξάνουν τον κίνδυνο κατά τη μετάφραση.
 *
 * ΣΥΝΕΠΕΙΑ ΜΕ ΤΟ ΑΡΧΕΙΟ ΔΡΑΣΤΗΡΙΟΤΗΤΩΝ
 *   Το περιεχόμενο αντιστοιχεί ένα προς ένα με τις 11 δραστηριότητες
 *   επεξεργασίας του Αρχείου του άρθρου 30. Σε έλεγχο, τα δύο έγγραφα
 *   πρέπει να λένε το ίδιο πράγμα.
 *
 * ΓΛΩΣΣΕΣ
 *   Ελληνικά και αγγλικά. Οι υπόλοιπες γλώσσες πέφτουν στα αγγλικά έως
 *   ότου γίνει επαγγελματική μετάφραση — νομικό κείμενο δεν μεταφράζεται
 *   μηχανικά με ασφάλεια.
 *
 * ΔΕΝ ΣΥΝΙΣΤΑ ΝΟΜΙΚΗ ΣΥΜΒΟΥΛΗ
 *   Συντάχθηκε με βάση τις πραγματικές ροές δεδομένων της πλατφόρμας.
 *   Απαιτείται έλεγχος από νομικό σύμβουλο πριν τεθεί σε ισχύ.
 */

export const LEGAL_VERSION = '1.3'
export const LEGAL_UPDATED = '2026-12-03'

export type LegalSection = { title: string; body: string }
export type LegalDoc = { title: string; intro: string; sections: LegalSection[] }

// ═══════════════════════════════════════════════════════════════════════
//  ΠΟΛΙΤΙΚΗ ΑΠΟΡΡΗΤΟΥ — ΕΛΛΗΝΙΚΑ
// ═══════════════════════════════════════════════════════════════════════
const privacyEl: LegalDoc = {
  title: 'Πολιτική Απορρήτου',
  intro:
    'Η παρούσα πολιτική περιγράφει πώς η GLOBIPET Ι.Κ.Ε. συλλέγει, χρησιμοποιεί ' +
    'και προστατεύει τα προσωπικά σου δεδομένα όταν χρησιμοποιείς την πλατφόρμα GlobiPet. ' +
    'Είναι γραμμένη ώστε να διαβάζεται, όχι για να καλύπτει νομικά κενά.',
  sections: [
    {
      title: '1. Ποιος είναι υπεύθυνος',
      body:
        'Υπεύθυνος επεξεργασίας είναι η GLOBIPET ΙΔΙΩΤΙΚΗ ΚΕΦΑΛΑΙΟΥΧΙΚΗ ΕΤΑΙΡΕΙΑ (GLOBIPET Ι.Κ.Ε.), ' +
        'με ΑΦΜ 803419330 και αριθμό ΓΕΜΗ 196535701000, που λειτουργεί την πλατφόρμα GlobiPet.\n\n' +
        'Για κάθε θέμα προστασίας δεδομένων: legal@globipet.com\n\n' +
        'Δεν έχει οριστεί Υπεύθυνος Προστασίας Δεδομένων. Η ανάγκη ορισμού επανεξετάζεται ' +
        'καθώς μεγαλώνει η πλατφόρμα.',
    },
    {
      title: '2. Ποια δεδομένα συλλέγουμε',
      body:
        'Στοιχεία λογαριασμού: ονοματεπώνυμο, email, τηλέφωνο, ημερομηνία γέννησης, ' +
        'διεύθυνση, φωτογραφία προφίλ, γλώσσα προτίμησης.\n\n' +
        'Στοιχεία κατοικιδίων: όνομα, είδος, φυλή, ηλικία, βάρος, αριθμός microchip.\n\n' +
        'Ιατρικά δεδομένα κατοικιδίων: εμβολιασμοί, φάρμακα, αλλεργίες, χρόνιες παθήσεις, ' +
        'εξετάσεις, απεικονίσεις, χειρουργεία, οδοντιατρικά, γενετικοί έλεγχοι.\n\n' +
        'Δεδομένα χρήσης: κρατήσεις, παραγγελίες, αξιολογήσεις, δημοσιεύσεις στην κοινότητα.\n\n' +
        'Τεχνικά δεδομένα: διεύθυνση IP, τύπος συσκευής, χρόνος πρόσβασης.\n\n' +
        'Προαιρετικά: τοποθεσία κατοικιδίου μέσω συσκευής εντοπισμού, εφόσον το ενεργοποιήσεις.\n\n' +
        'Δεν συλλέγουμε ποτέ στοιχεία τραπεζικής κάρτας. Οι πληρωμές κρατήσεων, παραγγελιών, ' +
        'τηλεϊατρικής και εκδηλώσεων γίνονται απευθείας στη Viva Payments και οι πληρωμές ' +
        'συνδρομών (συνδρομή τροφής, πακέτα AI) απευθείας στη Stripe. Τα στοιχεία της κάρτας ' +
        'δεν περνούν από τα συστήματά μας.',
    },
    {
      title: '3. Γιατί τα χρησιμοποιούμε',
      body:
        'Για να λειτουργεί ο λογαριασμός σου και να μπορείς να συνδέεσαι.\n\n' +
        'Για να κρατάς ραντεβού με παρόχους και να ολοκληρώνονται οι υπηρεσίες.\n\n' +
        'Για να τηρείς το ιατρικό ιστορικό του ζώου σου σε ένα σημείο.\n\n' +
        'Για να αγοράζεις προϊόντα και να εκδίδονται τα παραστατικά που απαιτεί ο νόμος.\n\n' +
        'Για να σου στέλνουμε ειδοποιήσεις σχετικές με τις κρατήσεις σου.\n\n' +
        'Για να προστατεύουμε την πλατφόρμα από κακόβουλη χρήση.\n\n' +
        'Δεν πουλάμε δεδομένα σε τρίτους. Δεν κάνουμε αυτοματοποιημένη λήψη αποφάσεων ' +
        'που να παράγει έννομα αποτελέσματα για εσένα.',
    },
    {
      title: '4. Σε ποια νομική βάση',
      body:
        'Εκτέλεση σύμβασης — άρθρο 6 παρ. 1 στοιχ. β΄: λογαριασμός, κρατήσεις, παραγγελίες, ' +
        'ιατρικός φάκελος, τηλεϊατρική.\n\n' +
        'Συγκατάθεση — άρθρο 6 παρ. 1 στοιχ. α΄: υπηρεσίες τεχνητής νοημοσύνης, εντοπισμός ' +
        'τοποθεσίας, εμπορική επικοινωνία (ενημερωτικά email). Μπορείς να την ανακαλέσεις ' +
        'ανά πάσα στιγμή.\n\n' +
        'Νομική υποχρέωση — άρθρο 6 παρ. 1 στοιχ. γ΄: τήρηση φορολογικών παραστατικών.\n\n' +
        'Έννομο συμφέρον — άρθρο 6 παρ. 1 στοιχ. στ΄: ασφάλεια συστημάτων, λειτουργία της ' +
        'κοινότητας. Μπορείς να εναντιωθείς.',
    },
    {
      title: '5. Με ποιους μοιραζόμαστε δεδομένα',
      body:
        'Με τον πάροχο που επιλέγεις: όταν κάνεις κράτηση, λαμβάνει το όνομά σου, το email ' +
        'σου και τα στοιχεία του ραντεβού. Δεν βλέπει τον ιατρικό φάκελο του ζώου σου εκτός ' +
        'αν του τον κοινοποιήσεις ρητά.\n\n' +
        'Με τον έμπορο από τον οποίο αγοράζεις: λαμβάνει το όνομα, τη διεύθυνση και το ' +
        'τηλέφωνο αποστολής και τα προϊόντα που αγόρασες από αυτόν — όχι όσα αγόρασες από ' +
        'άλλους εμπόρους — για να εκτελέσει την παραγγελία.\n\n' +
        'Με άλλους χρήστες: μόνο ό,τι δημοσιεύεις εσύ στην κοινότητα.\n\n' +
        'Με τις αρχές: μόνο εφόσον υπάρχει νόμιμη υποχρέωση.\n\n' +
        'Δεν διαβιβάζουμε δεδομένα για διαφημιστικούς σκοπούς.',
    },
    {
      title: '6. Ποιοι μας υποστηρίζουν τεχνικά',
      body:
        'Railway — φιλοξενία εφαρμογής και βάσης δεδομένων. Εγκαταστάσεις στην ΕΕ.\n\n' +
        'Cloudflare — δίκτυο διανομής και αποθήκευση αρχείων. Εγκαταστάσεις στην ΕΕ.\n\n' +
        'Viva Payments — πληρωμές κρατήσεων, παραγγελιών, τηλεϊατρικής και εκδηλώσεων. Ελλάδα.\n\n' +
        'Stripe — πληρωμές συνδρομών (συνδρομή τροφής, πακέτα AI). Λαμβάνει το email σου και ' +
        'τα στοιχεία της συνδρομής· τα στοιχεία της κάρτας τα καταχωρείς απευθείας στη σελίδα ' +
        'πληρωμής της. ΗΠΑ.\n\n' +
        'Resend — αποστολή email. ΗΠΑ.\n\n' +
        'Anthropic — υπηρεσίες τεχνητής νοημοσύνης. ΗΠΑ. Λαμβάνει μόνο το περιεχόμενο που ' +
        'υποβάλλεις για ανάλυση, και δεν το χρησιμοποιεί για εκπαίδευση μοντέλων.\n\n' +
        '8x8 (Jitsi as a Service) — βιντεοκλήσεις τηλεϊατρικής. Λαμβάνει το όνομα, το email και ' +
        'τη φωτογραφία προφίλ σου, καθώς και τον ήχο και την εικόνα της κλήσης. Αν η υπηρεσία ' +
        'δεν είναι διαθέσιμη, η κλήση γίνεται μέσω της δημόσιας υπηρεσίας meet.jit.si, που ' +
        'λαμβάνει το όνομα εμφάνισής σου. ΗΠΑ.\n\n' +
        'Mapbox — χάρτες στον ιστότοπο (χάρτης υπηρεσιών, επιλογή τοποθεσίας, εντοπισμός ' +
        'κατοικιδίου). Όταν ανοίγεις έναν χάρτη, λαμβάνει τη διεύθυνση IP σου και την περιοχή ' +
        'που προβάλλεται — στον εντοπισμό, άρα και την κατά προσέγγιση θέση του κατοικιδίου. ΗΠΑ.\n\n' +
        'OpenStreetMap (Nominatim) — μετατροπή διευθύνσεων υπηρεσιών και κοινοτήτων σε ' +
        'συντεταγμένες. Λαμβάνει μόνο το κείμενο της διεύθυνσης, από τους διακομιστές μας. ' +
        'OpenStreetMap Foundation, Ηνωμένο Βασίλειο.\n\n' +
        'Google — σύνδεση με λογαριασμό Google, αν την επιλέξεις (λαμβάνουμε όνομα, email και ' +
        'φωτογραφία προφίλ)· συγχρονισμός κρατήσεων με το Google Calendar του παρόχου, αν τον ' +
        'ενεργοποιήσει (τίτλος υπηρεσίας, όνομα πελάτη, σημειώσεις, ημερομηνία, ώρα και ' +
        'τοποθεσία της κράτησης)· παράδοση ειδοποιήσεων push σε συσκευές Android (Firebase ' +
        'Cloud Messaging). ΗΠΑ.\n\n' +
        'Meta (Facebook) — σύνδεση με λογαριασμό Facebook, αν την επιλέξεις. Λαμβάνουμε όνομα, ' +
        'email και φωτογραφία προφίλ. ΗΠΑ.\n\n' +
        'Apple — σύνδεση με Apple στην εφαρμογή iOS, αν την επιλέξεις. Λαμβάνουμε email (ή ' +
        'κρυφή διεύθυνση προώθησης της Apple, αν την επιλέξεις) και, την πρώτη φορά, όνομα. ΗΠΑ.\n\n' +
        'Microsoft — συγχρονισμός κρατήσεων με το Outlook Calendar του παρόχου, αν τον ' +
        'ενεργοποιήσει· ίδια στοιχεία με το Google Calendar. ΗΠΑ.\n\n' +
        'Expo — αποστολή ειδοποιήσεων push στην εφαρμογή κινητού. Λαμβάνει το αναγνωριστικό ' +
        'της συσκευής σου και τον τίτλο και το κείμενο της ειδοποίησης, και τα προωθεί στην ' +
        'υπηρεσία push της Google (Android) ή της Apple (iOS). ΗΠΑ. Στον browser, οι ειδοποιήσεις ' +
        'push παραδίδονται μέσω της υπηρεσίας push του κατασκευαστή του browser σου.\n\n' +
        'Καθένας ενεργεί κατ’ εντολή μας και μόνο για τον σκοπό που του αναθέτουμε.',
    },
    {
      title: '7. Διαβιβάσεις εκτός Ευρώπης',
      body:
        'Ορισμένοι από τους παρόχους της ενότητας 6 εδρεύουν ή επεξεργάζονται δεδομένα στις ' +
        'ΗΠΑ: Stripe, Resend, Anthropic, 8x8, Mapbox, Google, Meta, Apple, Microsoft και Expo.\n\n' +
        'Οι διαβιβάσεις αυτές γίνονται βάσει κατάλληλων εγγυήσεων κατά το κεφάλαιο V του ' +
        'Γενικού Κανονισμού — π.χ. Τυποποιημένες Συμβατικές Ρήτρες της Ευρωπαϊκής Επιτροπής ' +
        'ή το πλαίσιο EU‑US Data Privacy Framework, όπου ο πάροχος είναι πιστοποιημένος.\n\n' +
        'Η OpenStreetMap Foundation εδρεύει στο Ηνωμένο Βασίλειο, για το οποίο υπάρχει ' +
        'απόφαση επάρκειας της Ευρωπαϊκής Επιτροπής.\n\n' +
        'Η εφαρμογή και η βάση δεδομένων φιλοξενούνται εντός Ευρωπαϊκής Ένωσης.',
    },
    {
      title: '8. Πόσο καιρό τα κρατάμε',
      body:
        'Λογαριασμός και προφίλ κατοικιδίων: όσο ο λογαριασμός είναι ενεργός.\n\n' +
        'Μετά από αίτημα διαγραφής: 30 ημέρες περίοδος χάριτος για να αλλάξεις γνώμη, και ' +
        'μετά οριστική διαγραφή.\n\n' +
        'Κρατήσεις, παραγγελίες, συνεδρίες τηλεϊατρικής, συνδρομές και κριτικές: διατηρούνται ' +
        'για λογιστικούς και φορολογικούς λόγους. Με τη διαγραφή του λογαριασμού αποσυνδέονται ' +
        'από αυτόν: το email σου αντικαθίσταται και, στις κρατήσεις και τις κριτικές, και το ' +
        'όνομά σου. Τα στοιχεία αποστολής μιας παραγγελίας διατηρούνται όπως καταχωρίστηκαν.\n\n' +
        'Ιστορικό τοποθεσίας: 90 ημέρες.\n\n' +
        'Ειδοποιήσεις: δώδεκα μήνες.\n\n' +
        'Στατιστικά προβολών προωθήσεων και προϊόντων, που κρατούν μόνο κατακερματισμένη ' +
        'μορφή της IP και του browser: 90 ημέρες.\n\n' +
        'Μηνύματα της φόρμας επικοινωνίας: δύο έτη μετά την απάντηση ή την αρχειοθέτηση.\n\n' +
        'Αιτήματα διαγραφής που ακυρώθηκαν ή δεν ολοκληρώθηκαν: τρία έτη.\n\n' +
        'Συγκαταθέσεις: πέντε έτη μετά την ανάκληση, ως απόδειξη ότι τηρήσαμε τον νόμο.\n\n' +
        'Τεχνικά αρχεία καταγραφής: έξι μήνες. Εξαίρεση: οι καταγραφές που τεκμηριώνουν πληρωμές, επιστροφές χρημάτων και συνδρομές (π.χ. ότι μια επιστροφή έγινε) τηρούνται όσο και τα αντίστοιχα οικονομικά στοιχεία, για την αποφυγή διπλών χρεώσεων ή επιστροφών.',
    },
    {
      title: '9. Τα δικαιώματά σου',
      body:
        'Πρόσβαση — άρθρο 15: κατεβάζεις πλήρες αρχείο με όλα τα δεδομένα σου, από τις ' +
        'ρυθμίσεις του λογαριασμού.\n\n' +
        'Διόρθωση — άρθρο 16: διορθώνεις τα στοιχεία σου από το προφίλ.\n\n' +
        'Διαγραφή — άρθρο 17: ζητάς διαγραφή λογαριασμού. Εκτελείται σε 30 ημέρες και ' +
        'μπορείς να την ακυρώσεις μέσα σε αυτό το διάστημα.\n\n' +
        'Φορητότητα — άρθρο 20: το ίδιο αρχείο, σε μορφή που διαβάζεται από άλλο σύστημα.\n\n' +
        'Ανάκληση συγκατάθεσης — άρθρο 7 παρ. 3: από τις προτιμήσεις cookies και τις ' +
        'ρυθμίσεις λογαριασμού.\n\n' +
        'Εναντίωση — άρθρο 21 και Περιορισμός — άρθρο 18: με αίτημα στο legal@globipet.com.\n\n' +
        'Απαντάμε εντός ενός μήνα. Αν το αίτημα είναι σύνθετο, μπορεί να παραταθεί κατά ' +
        'δύο μήνες, και θα σε ενημερώσουμε.\n\n' +
        'Έχεις επίσης δικαίωμα καταγγελίας στην Αρχή Προστασίας Δεδομένων Προσωπικού ' +
        'Χαρακτήρα, Λ. Κηφισίας 1-3, 115 23 Αθήνα, www.dpa.gr',
    },
    {
      title: '10. Πώς τα προστατεύουμε',
      body:
        'Όλη η επικοινωνία είναι κρυπτογραφημένη με TLS.\n\n' +
        'Οι κωδικοί αποθηκεύονται με bcrypt και δεν είναι αναστρέψιμοι. Ούτε εμείς μπορούμε ' +
        'να δούμε τον κωδικό σου.\n\n' +
        'Οι σύνδεσμοι επαναφοράς κωδικού αποθηκεύονται ως hash και ισχύουν μία ώρα.\n\n' +
        'Υπάρχουν αυστηρά όρια στις προσπάθειες σύνδεσης, για προστασία από επιθέσεις.\n\n' +
        'Τα αρχεία που ανεβάζεις ελέγχονται ως προς τον πραγματικό τους τύπο, όχι μόνο ως ' +
        'προς την επέκταση.\n\n' +
        'Κάθε πάροχος βλέπει αποκλειστικά τα δικά του δεδομένα.\n\n' +
        'Η βάση δεδομένων διαθέτει δυνατότητα επαναφοράς σε χρονικό σημείο.',
    },
    {
      title: '11. Cookies',
      body:
        'Χρησιμοποιούμε μόνο ό,τι είναι απαραίτητο για τη λειτουργία της πλατφόρμας: σύνδεση, ' +
        'γλώσσα και θέμα, αποθηκευμένα στον browser σου, και ένα προσωρινό cookie ασφαλείας, ' +
        'δέκα λεπτών, κατά τη σύνδεση με Google ή Facebook. Αυτά δεν απαιτούν συγκατάθεση.\n\n' +
        'Δεν χρησιμοποιούμε cookies ή εργαλεία στατιστικών και διαφήμισης. Αν προστεθούν, θα ' +
        'ζητηθεί πρώτα η συγκατάθεσή σου.\n\n' +
        'Όταν ανοίγεις έναν χάρτη, ο ιστότοπος φορτώνει χάρτες από τη Mapbox, που λαμβάνει τη ' +
        'διεύθυνση IP σου.\n\n' +
        'Στη σελίδα «Cookies» (σύνδεσμος στο κάτω μέρος του ιστότοπου· στην εφαρμογή, ' +
        '«Συγκαταθέσεις») επιλέγεις αν θέλεις να λαμβάνεις ενημερωτικά email.',
    },
    {
      title: '12. Ηλικία',
      body:
        'Η εγγραφή επιτρέπεται από τα 15 έτη και άνω, σύμφωνα με το όριο που ισχύει στην ' +
        'Ελλάδα για τη συγκατάθεση ανηλίκου σε υπηρεσίες της κοινωνίας της πληροφορίας.\n\n' +
        'Η ημερομηνία γέννησης ζητείται κατά την εγγραφή με email και κωδικό, και στην πρώτη ' +
        'σύνδεση με Google ή Facebook· ο έλεγχος γίνεται αυτόματα. Αν δηλωθεί ηλικία κάτω ' +
        'των 15, ο λογαριασμός κλείνει και διαγράφεται.\n\n' +
        'Για συναλλαγές και πληρωμές ενδέχεται να απαιτείται ενηλικίωση ή συναίνεση ' +
        'κηδεμόνα, κατά τις διατάξεις περί δικαιοπρακτικής ικανότητας.\n\n' +
        'Αν διαπιστώσουμε λογαριασμό κάτω των 15, τον διαγράφουμε.',
    },
    {
      title: '13. Δεδομένα υγείας ζώων',
      body:
        'Ο ιατρικός φάκελος αφορά το ζώο σου, όχι εσένα. Τα δεδομένα υγείας ζώου δεν ' +
        'συνιστούν ειδική κατηγορία δεδομένων κατά το άρθρο 9 του Κανονισμού, το οποίο ' +
        'αφορά φυσικά πρόσωπα.\n\n' +
        'Παραμένουν όμως δικά σου προσωπικά δεδομένα, επειδή συνδέονται με τον λογαριασμό ' +
        'σου. Τα προστατεύουμε με την ίδια σοβαρότητα.',
    },
    {
      title: '14. Αλλαγές στην πολιτική',
      body:
        'Αν αλλάξει κάτι ουσιώδες, θα σε ενημερώσουμε με email ή με ειδοποίηση μέσα στην ' +
        'πλατφόρμα, πριν τεθεί σε ισχύ.\n\n' +
        'Η ημερομηνία τελευταίας ενημέρωσης εμφανίζεται στην κορυφή της σελίδας.',
    },
    {
      title: '15. Επικοινωνία',
      body:
        'Για κάθε ερώτημα ή άσκηση δικαιώματος: legal@globipet.com\n\n' +
        'GLOBIPET Ι.Κ.Ε. · ΑΦΜ 803419330 · ΓΕΜΗ 196535701000',
    },
  ],
}

// ═══════════════════════════════════════════════════════════════════════
//  ΟΡΟΙ ΧΡΗΣΗΣ — ΕΛΛΗΝΙΚΑ
// ═══════════════════════════════════════════════════════════════════════
const termsEl: LegalDoc = {
  title: 'Όροι Χρήσης',
  intro:
    'Οι παρόντες όροι διέπουν τη χρήση της πλατφόρμας GlobiPet. Με τη δημιουργία ' +
    'λογαριασμού δηλώνεις ότι τους αποδέχεσαι.',
  sections: [
    {
      title: '1. Τι είναι το GlobiPet',
      body:
        'Το GlobiPet είναι πλατφόρμα διαμεσολάβησης που συνδέει ιδιοκτήτες κατοικιδίων με ' +
        'παρόχους υπηρεσιών — κτηνιατρεία, grooming, εκπαιδευτές, sitters, walkers, ' +
        'μεταφορείς, φωτογράφους — και με ανεξάρτητους εμπόρους που πωλούν προϊόντα για ' +
        'κατοικίδια. Η GlobiPet δεν πωλεί δικά της προϊόντα.\n\n' +
        'Λειτουργεί από την GLOBIPET Ι.Κ.Ε., ΑΦΜ 803419330, ΓΕΜΗ 196535701000.',
    },
    {
      title: '2. Ο ρόλος μας',
      body:
        'Είμαστε διαμεσολαβητής. Οι υπηρεσίες παρέχονται από ανεξάρτητους επαγγελματίες, ' +
        'όχι από εμάς.\n\n' +
        'Δεν εγγυόμαστε την ποιότητα, την καταλληλότητα ή το αποτέλεσμα των υπηρεσιών που ' +
        'παρέχει τρίτος. Η σύμβαση υπηρεσίας συνάπτεται ανάμεσα σε εσένα και τον πάροχο.\n\n' +
        'Το ίδιο ισχύει για τα προϊόντα: τα πωλεί ο έμπορος που αναφέρεται στη σελίδα κάθε ' +
        'προϊόντος («Πωλείται από», με επωνυμία, ΑΦΜ, έδρα και στοιχεία επικοινωνίας). Η ' +
        'σύμβαση πώλησης συνάπτεται ανάμεσα σε εσένα και τον έμπορο.\n\n' +
        'Ελέγχουμε τα βασικά στοιχεία των παρόχων και των εμπόρων κατά την εγγραφή, αλλά δεν ' +
        'πιστοποιούμε τα προσόντα τους.',
    },
    {
      title: '3. Λογαριασμός',
      body:
        'Πρέπει να είσαι τουλάχιστον 15 ετών.\n\n' +
        'Τα στοιχεία που δηλώνεις πρέπει να είναι ακριβή και ενημερωμένα.\n\n' +
        'Είσαι υπεύθυνος για τη φύλαξη του κωδικού σου και για κάθε ενέργεια που γίνεται ' +
        'από τον λογαριασμό σου.\n\n' +
        'Ένας λογαριασμός ανά πρόσωπο. Δεν επιτρέπεται η μεταβίβαση.',
    },
    {
      title: '4. Κρατήσεις και ακυρώσεις',
      body:
        'Η κράτηση δεσμεύει εσένα και τον πάροχο.\n\n' +
        'Ακύρωση από εσένα: έως 24 ώρες πριν το ραντεβού επιστρέφεται ολόκληρο το ποσό· ' +
        'μέσα στις τελευταίες 24 ώρες επιστρέφεται το 50%. Μετά την ώρα έναρξης η κράτηση δεν ' +
        'ακυρώνεται. Οι ίδιοι κανόνες ισχύουν για τις συνεδρίες τηλεϊατρικής.\n\n' +
        'Ακύρωση από τον πάροχο ή από εμάς: επιστρέφεται πάντα ολόκληρο το ποσό.\n\n' +
        'Αλλαγή ημερομηνίας ή ώρας πληρωμένου ραντεβού από εσένα: έως 24 ώρες πριν από αυτό.\n\n' +
        'Εκδηλώσεις με πληρωμή: πλήρης επιστροφή αν ακυρώσεις τη θέση σου έως 48 ώρες πριν ' +
        'την έναρξη· αργότερα η θέση δεν ακυρώνεται.\n\n' +
        'Οι ώρες υπολογίζονται με ώρα Ελλάδας. Το ποσό της επιστροφής εμφανίζεται πριν ' +
        'επιβεβαιώσεις την ακύρωση.\n\n' +
        'Επαναλαμβανόμενες μη εμφανίσεις σε ραντεβού μπορεί να οδηγήσουν σε περιορισμό ' +
        'του λογαριασμού.',
    },
    {
      title: '5. Αγορές προϊόντων',
      body:
        'Κάθε έμπορος στέλνει τα δικά του προϊόντα χωριστά. Τα μεταφορικά υπολογίζονται ανά ' +
        'έμπορο και εμφανίζονται πριν την πληρωμή· η δωρεάν αποστολή ισχύει όταν οι αγορές ' +
        'από τον ίδιο έμπορο ξεπερνούν το όριο που αναγράφεται.\n\n' +
        'Την πορεία κάθε αποστολής (προετοιμασία, αποστολή με αριθμό, παράδοση) τη βλέπεις στις ' +
        'παραγγελίες σου.\n\n' +
        'Υπαναχώρηση: μπορείς να υπαναχωρήσεις από την αγορά εντός 14 ημερών από την παραλαβή, ' +
        'χωρίς αιτιολογία, ενημερώνοντας τον έμπορο ή εμάς. Το ποσό επιστρέφεται με τον ίδιο ' +
        'τρόπο πληρωμής το αργότερο εντός 14 ημερών από την ενημέρωση· ο έμπορος μπορεί να ' +
        'περιμένει να παραλάβει πίσω το προϊόν. Εξαιρούνται όσα εξαιρεί ο νόμος (π.χ. ' +
        'σφραγισμένα προϊόντα που αποσφραγίστηκαν για λόγους υγιεινής, ευπαθή).\n\n' +
        'Η νόμιμη εγγύηση και η ευθύνη για ελαττωματικό προϊόν βαρύνουν τον έμπορο. Για ' +
        'οποιοδήποτε πρόβλημα μπορείς να απευθυνθείς και σε εμάς και θα σε βοηθήσουμε.',
    },
    {
      title: '6. Πληρωμές',
      body:
        'Οι πληρωμές κρατήσεων, παραγγελιών, τηλεϊατρικής και εκδηλώσεων διεκπεραιώνονται από ' +
        'τη Viva Payments και οι πληρωμές συνδρομών από τη Stripe. Δεν αποθηκεύουμε στοιχεία ' +
        'κάρτας.\n\n' +
        'Συνδρομή τροφής: χρεώνεται μηνιαία, με διάρκεια 12 μηνών. Την ακυρώνεις οποτεδήποτε ' +
        'από τις συνδρομές σου. Η ακύρωση ισχύει αμέσως και δεν γίνεται νέα χρέωση· η ' +
        'παράδοση του μήνα που έχει ήδη πληρωθεί αποστέλλεται κανονικά.\n\n' +
        'Οι τιμές εμφανίζονται με ΦΠΑ όπου απαιτείται.\n\n' +
        'Τις πληρωμές για κρατήσεις και αγορές τις εισπράττουμε για λογαριασμό του παρόχου ή ' +
        'του εμπόρου και του τις αποδίδουμε, αφού παρακρατήσουμε την προμήθεια της ' +
        'πλατφόρμας. Η προμήθεια δεν επιβαρύνει εσένα — η τιμή που βλέπεις είναι η τελική.',
    },
    {
      title: '7. Υποχρεώσεις παρόχων',
      body:
        'Οι έμποροι δεσμεύονται επιπλέον από τη Σύμβαση Εμπόρου (globipet.com/merchant-agreement).\n\n' +
        'Ο πάροχος οφείλει να διαθέτει τις άδειες και τα προσόντα που απαιτεί ο νόμος για ' +
        'τη δραστηριότητά του.\n\n' +
        'Οφείλει να δηλώνει με ακρίβεια τις υπηρεσίες, τις τιμές και τη διαθεσιμότητά του.\n\n' +
        'Είναι υπεύθυνος για τα στοιχεία του προσωπικού που καταχωρεί, περιλαμβανομένων ' +
        'των ειδικοτήτων και των αριθμών μητρώου.\n\n' +
        'Ευθύνεται αποκλειστικά για την υπηρεσία που παρέχει.',
    },
    {
      title: '8. Περιεχόμενο χρηστών',
      body:
        'Ό,τι δημοσιεύεις παραμένει δικό σου. Μας παραχωρείς άδεια να το εμφανίζουμε στην ' +
        'πλατφόρμα.\n\n' +
        'Δεν επιτρέπεται περιεχόμενο παράνομο, προσβλητικό, παραπλανητικό, ή που παραβιάζει ' +
        'δικαιώματα τρίτων.\n\n' +
        'Οι αξιολογήσεις πρέπει να βασίζονται σε πραγματική εμπειρία. Μπορείς να αφήσεις μία ' +
        'αξιολόγηση για κάθε κράτηση που ολοκληρώθηκε ή πληρώθηκε.\n\n' +
        'Μηδενική ανοχή: δεν επιτρέπεται περιεχόμενο που παρενοχλεί, απειλεί, προσβάλλει ή ' +
        'εκφοβίζει, ρητορική μίσους ή βίας, σεξουαλικό περιεχόμενο, spam και κακοποίηση ζώων.\n\n' +
        'Σε κάθε δημοσίευση, σχόλιο και μήνυμα μπορείς να επιλέξεις «Αναφορά περιεχομένου» ή ' +
        '«Αποκλεισμός χρήστη». Ο αποκλεισμένος χρήστης δεν εμφανίζεται πια σε σένα· τον ' +
        'αποκλεισμό τον αναιρείς από τις ρυθμίσεις απορρήτου.\n\n' +
        'Εξετάζουμε κάθε αναφορά εντός 24 ωρών. Αφαιρούμε περιεχόμενο που παραβιάζει τους όρους ' +
        'και αναστέλλουμε ή διακόπτουμε τον λογαριασμό όποιου το δημοσίευσε.',
    },
    {
      title: '9. Υπηρεσίες τεχνητής νοημοσύνης',
      body:
        'Οι λειτουργίες AI είναι ενημερωτικές και υποστηρικτικές.\n\n' +
        'ΔΕΝ αποτελούν κτηνιατρική διάγνωση και δεν υποκαθιστούν την εξέταση από ' +
        'κτηνίατρο.\n\n' +
        'Σε περίπτωση ανησυχίας για την υγεία του ζώου σου, απευθύνσου σε κτηνίατρο.\n\n' +
        'Δεν φέρουμε ευθύνη για αποφάσεις που λαμβάνεις βασιζόμενος αποκλειστικά σε ' +
        'αποτέλεσμα AI.',
    },
    {
      title: '10. Ιατρικός φάκελος',
      body:
        'Ο φάκελος είναι εργαλείο οργάνωσης, όχι επίσημο ιατρικό αρχείο.\n\n' +
        'Εσύ είσαι υπεύθυνος για την ακρίβεια όσων καταχωρείς.\n\n' +
        'Σου συνιστούμε να διατηρείς και δικά σου αντίγραφα των σημαντικών εγγράφων.',
    },
    {
      title: '11. Απαγορευμένες χρήσεις',
      body:
        'Απαγορεύεται η χρήση της πλατφόρμας για παράνομο σκοπό, η προσπάθεια παράκαμψης ' +
        'των μέτρων ασφαλείας, η αυτοματοποιημένη συλλογή δεδομένων, η πλαστοπροσωπία, ' +
        'και η δημιουργία ψευδών κρατήσεων ή αξιολογήσεων.',
    },
    {
      title: '12. Διακοπή λογαριασμού',
      body:
        'Μπορείς να διαγράψεις τον λογαριασμό σου οποτεδήποτε από τις ρυθμίσεις.\n\n' +
        'Μπορούμε να αναστείλουμε ή να τερματίσουμε λογαριασμό που παραβιάζει τους όρους, ' +
        'με προηγούμενη ενημέρωση εκτός αν συντρέχει σοβαρός λόγος.\n\n' +
        'Εκκρεμείς υποχρεώσεις παραμένουν και μετά τη διακοπή.',
    },
    {
      title: '13. Ευθύνη',
      body:
        'Η πλατφόρμα παρέχεται όπως είναι. Καταβάλλουμε κάθε εύλογη προσπάθεια για τη ' +
        'διαθεσιμότητα και την ασφάλειά της, χωρίς να εγγυόμαστε αδιάλειπτη λειτουργία.\n\n' +
        'Δεν ευθυνόμαστε για ζημία που προκύπτει από την παροχή υπηρεσίας τρίτου.\n\n' +
        'Καμία διάταξη των παρόντων όρων δεν περιορίζει δικαιώματα που σου αναγνωρίζει ' +
        'αναγκαστικού δικαίου διάταξη περί προστασίας καταναλωτή.',
    },
    {
      title: '14. Αλλαγές στους όρους',
      body:
        'Θα σε ενημερώνουμε για ουσιώδεις αλλαγές πριν τεθούν σε ισχύ.\n\n' +
        'Η συνέχιση της χρήσης μετά την ενημέρωση σημαίνει αποδοχή.',
    },
    {
      title: '15. Εφαρμοστέο δίκαιο',
      body:
        'Εφαρμόζεται το ελληνικό δίκαιο.\n\n' +
        'Αρμόδια είναι τα δικαστήρια Αθηνών, με την επιφύλαξη των δικαιωμάτων που έχεις ' +
        'ως καταναλωτής να προσφύγεις στα δικαστήρια της κατοικίας σου.\n\n' +
        'Για εξωδικαστική επίλυση μπορείς να απευθυνθείς στην πλατφόρμα ηλεκτρονικής ' +
        'επίλυσης διαφορών της Ευρωπαϊκής Επιτροπής.',
    },
    {
      title: '16. Επικοινωνία',
      body:
        'GLOBIPET Ι.Κ.Ε. · ΑΦΜ 803419330 · ΓΕΜΗ 196535701000\n\n' +
        'legal@globipet.com',
    },
  ],
}

// ═══════════════════════════════════════════════════════════════════════
//  PRIVACY POLICY — ENGLISH
// ═══════════════════════════════════════════════════════════════════════
const privacyEn: LegalDoc = {
  title: 'Privacy Policy',
  intro:
    'This policy explains how GLOBIPET P.C. collects, uses and protects your ' +
    'personal data when you use the GlobiPet platform. It is written to be read, not to ' +
    'cover legal gaps.',
  sections: [
    {
      title: '1. Who is responsible',
      body:
        'The data controller is GLOBIPET PRIVATE COMPANY (GLOBIPET P.C.), VAT 803419330, ' +
        'General Commercial Registry (GEMI) no. 196535701000, operating the GlobiPet platform.\n\n' +
        'For any data protection matter: legal@globipet.com\n\n' +
        'No Data Protection Officer has been appointed. The need for one is reassessed as ' +
        'the platform grows.',
    },
    {
      title: '2. What data we collect',
      body:
        'Account details: full name, email, phone, date of birth, address, profile photo, ' +
        'preferred language.\n\n' +
        'Pet details: name, species, breed, age, weight, microchip number.\n\n' +
        'Pet medical data: vaccinations, medication, allergies, chronic conditions, lab ' +
        'results, imaging, surgeries, dental records, genetic tests.\n\n' +
        'Usage data: bookings, orders, reviews, community posts.\n\n' +
        'Technical data: IP address, device type, access time.\n\n' +
        'Optional: pet location via tracking device, if you enable it.\n\n' +
        'We never collect card details. Payments for bookings, orders, telehealth and events ' +
        'go directly to Viva Payments, and subscription payments (food subscription, AI plans) ' +
        'go directly to Stripe. Card data never passes through our systems.',
    },
    {
      title: '3. Why we use it',
      body:
        'To run your account and let you sign in.\n\n' +
        'To let you book providers and complete services.\n\n' +
        'To keep your pet’s medical history in one place.\n\n' +
        'To sell products and issue the documents the law requires.\n\n' +
        'To send you notifications about your bookings.\n\n' +
        'To protect the platform from misuse.\n\n' +
        'We do not sell data. We do not make automated decisions producing legal effects ' +
        'for you.',
    },
    {
      title: '4. Legal basis',
      body:
        'Contract — Article 6(1)(b): account, bookings, orders, medical records, telehealth.\n\n' +
        'Consent — Article 6(1)(a): AI services, location tracking, marketing communications ' +
        '(newsletter emails). You may withdraw at any time.\n\n' +
        'Legal obligation — Article 6(1)(c): tax records.\n\n' +
        'Legitimate interest — Article 6(1)(f): security, community operation. You may object.',
    },
    {
      title: '5. Who we share with',
      body:
        'The provider you choose: when you book, they receive your name, email and booking ' +
        'details. They do not see your pet’s medical record unless you share it explicitly.\n\n' +
        'The merchant you buy from: receives your delivery name, address and phone and the ' +
        'products you bought from them — not what you bought from other merchants — to fulfil ' +
        'the order.\n\n' +
        'Other users: only what you publish in the community.\n\n' +
        'Authorities: only where legally required.\n\n' +
        'We do not share data for advertising.',
    },
    {
      title: '6. Our technical providers',
      body:
        'Railway — application and database hosting. EU facilities.\n\n' +
        'Cloudflare — content delivery and file storage. EU facilities.\n\n' +
        'Viva Payments — payments for bookings, orders, telehealth and events. Greece.\n\n' +
        'Stripe — subscription payments (food subscription, AI plans). Receives your email and ' +
        'the subscription details; you enter your card details directly on its payment page. ' +
        'United States.\n\n' +
        'Resend — email delivery. United States.\n\n' +
        'Anthropic — AI services. United States. Receives only the content you submit for ' +
        'analysis, and does not use it to train models.\n\n' +
        '8x8 (Jitsi as a Service) — telehealth video calls. Receives your name, email and ' +
        'profile photo, as well as the call’s audio and video. If the service is unavailable, ' +
        'the call runs on the public meet.jit.si service, which receives your display name. ' +
        'United States.\n\n' +
        'Mapbox — maps on the website (services map, location picker, pet tracker). When you ' +
        'open a map it receives your IP address and the area shown — on the tracker, therefore ' +
        'also your pet’s approximate location. United States.\n\n' +
        'OpenStreetMap (Nominatim) — converts service and community addresses into ' +
        'coordinates. Receives only the address text, from our servers. OpenStreetMap ' +
        'Foundation, United Kingdom.\n\n' +
        'Google — Google sign-in, if you choose it (we receive name, email and profile photo); ' +
        'syncing bookings to a provider’s Google Calendar, if the provider enables it (service ' +
        'title, customer name, notes, date, time and location of the booking); delivery of push ' +
        'notifications to Android devices (Firebase Cloud Messaging). United States.\n\n' +
        'Meta (Facebook) — Facebook sign-in, if you choose it. We receive name, email and ' +
        'profile photo. United States.\n\n' +
        'Apple — Sign in with Apple in the iOS app, if you choose it. We receive your email ' +
        '(or Apple’s private relay address, if you choose it) and, the first time, your name. ' +
        'United States.\n\n' +
        'Microsoft — syncing bookings to a provider’s Outlook Calendar, if the provider enables ' +
        'it; same details as Google Calendar. United States.\n\n' +
        'Expo — push notifications to the mobile app. Receives your device identifier and the ' +
        'notification’s title and text, and forwards them to Google’s (Android) or Apple’s ' +
        '(iOS) push service. United States. In the browser, push notifications are delivered ' +
        'through your browser vendor’s push service.\n\n' +
        'Each acts on our instructions and only for the purpose we assign.',
    },
    {
      title: '7. Transfers outside Europe',
      body:
        'Some of the providers in section 6 are based in, or process data in, the United ' +
        'States: Stripe, Resend, Anthropic, 8x8, Mapbox, Google, Meta, Apple, Microsoft and Expo.\n\n' +
        'These transfers rely on appropriate safeguards under Chapter V of the GDPR — e.g. the ' +
        'European Commission’s Standard Contractual Clauses or the EU‑US Data Privacy ' +
        'Framework, where the provider is certified.\n\n' +
        'The OpenStreetMap Foundation is based in the United Kingdom, which is covered by a ' +
        'European Commission adequacy decision.\n\n' +
        'The application and the database are hosted within the European Union.',
    },
    {
      title: '8. How long we keep it',
      body:
        'Account and pet profiles: as long as the account is active.\n\n' +
        'After a deletion request: 30-day grace period, then permanent deletion.\n\n' +
        'Bookings, orders, telehealth sessions, subscriptions and reviews: kept for accounting ' +
        'and tax purposes. When the account is deleted they are detached from it: your email ' +
        'is replaced and, in bookings and reviews, so is your name. An order’s shipping ' +
        'details are kept as entered.\n\n' +
        'Location history: 90 days.\n\n' +
        'Notifications: twelve months.\n\n' +
        'Promotion and product view statistics, which hold only a hashed form of the IP ' +
        'address and browser: 90 days.\n\n' +
        'Contact form messages: two years after they are answered or archived.\n\n' +
        'Deletion requests that were cancelled or not completed: three years.\n\n' +
        'Consent records: five years after withdrawal, as proof of compliance.\n\n' +
        'Technical logs: six months. Exception: records documenting payments, refunds and subscriptions (e.g. that a refund was made) are kept as long as the related financial records, to prevent duplicate charges or refunds.',
    },
    {
      title: '9. Your rights',
      body:
        'Access — Article 15: download a complete file of your data from account settings.\n\n' +
        'Rectification — Article 16: edit your details in your profile.\n\n' +
        'Erasure — Article 17: request account deletion. Executed after 30 days; you may ' +
        'cancel within that period.\n\n' +
        'Portability — Article 20: the same file, in a machine-readable format.\n\n' +
        'Withdraw consent — Article 7(3): from cookie preferences and account settings.\n\n' +
        'Object — Article 21 and Restrict — Article 18: email legal@globipet.com.\n\n' +
        'We respond within one month, extendable by two months for complex requests, with ' +
        'notice to you.\n\n' +
        'You may also lodge a complaint with the Hellenic Data Protection Authority, ' +
        '1-3 Kifissias Ave, 115 23 Athens, www.dpa.gr',
    },
    {
      title: '10. How we protect it',
      body:
        'All traffic is encrypted with TLS.\n\n' +
        'Passwords are stored with bcrypt and cannot be reversed. Not even we can see them.\n\n' +
        'Password reset links are stored as hashes and expire after one hour.\n\n' +
        'Strict rate limits protect sign-in against brute force.\n\n' +
        'Uploaded files are checked by actual file signature, not just extension.\n\n' +
        'Each provider sees only their own data.\n\n' +
        'The database supports point-in-time recovery.',
    },
    {
      title: '11. Cookies',
      body:
        'We use only what the platform needs to work: sign-in, language and theme, stored in ' +
        'your browser, plus a temporary ten-minute security cookie during Google or Facebook ' +
        'sign-in. These do not require consent.\n\n' +
        'We do not use analytics or advertising cookies or tools. If any are added, we will ' +
        'ask for your consent first.\n\n' +
        'When you open a map, the website loads maps from Mapbox, which receives your IP ' +
        'address.\n\n' +
        'On the “Cookies” page (linked at the bottom of the website; in the app, “Consents”) ' +
        'you choose whether to receive newsletter emails.',
    },
    {
      title: '12. Age',
      body:
        'Registration is permitted from age 15, in line with the Greek threshold for a ' +
        'minor’s consent to information society services.\n\n' +
        'Date of birth is requested at email-and-password sign-up and at the first Google or ' +
        'Facebook sign-in, and checked automatically. If an age under 15 is entered, the ' +
        'account is closed and deleted.\n\n' +
        'Transactions and payments may require legal capacity or guardian consent.\n\n' +
        'If we find an account belonging to someone under 15, we delete it.',
    },
    {
      title: '13. Animal health data',
      body:
        'The medical record concerns your pet, not you. Animal health data is not a special ' +
        'category under Article 9, which applies to natural persons.\n\n' +
        'It remains your personal data because it is linked to your account, and we protect ' +
        'it with equal care.',
    },
    {
      title: '14. Changes to this policy',
      body:
        'If something material changes, we will tell you by email or in-platform notice ' +
        'before it takes effect.\n\n' +
        'The last updated date appears at the top of this page.',
    },
    {
      title: '15. Contact',
      body:
        'For any question or to exercise a right: legal@globipet.com\n\n' +
        'GLOBIPET P.C. · VAT 803419330 · GEMI 196535701000',
    },
  ],
}

// ═══════════════════════════════════════════════════════════════════════
//  TERMS OF SERVICE — ENGLISH
// ═══════════════════════════════════════════════════════════════════════
const termsEn: LegalDoc = {
  title: 'Terms of Service',
  intro:
    'These terms govern your use of the GlobiPet platform. By creating an account you ' +
    'accept them.',
  sections: [
    {
      title: '1. What GlobiPet is',
      body:
        'GlobiPet is a marketplace connecting pet owners with service providers — veterinary ' +
        'clinics, groomers, trainers, sitters, walkers, transport and photographers — and ' +
        'with independent merchants selling pet products. GlobiPet does not sell products of ' +
        'its own.\n\n' +
        'It is operated by GLOBIPET P.C., VAT 803419330, GEMI 196535701000.',
    },
    {
      title: '2. Our role',
      body:
        'We are an intermediary. Services are delivered by independent professionals, not ' +
        'by us.\n\n' +
        'We do not guarantee the quality, suitability or outcome of a third party’s service. ' +
        'The service contract is between you and the provider.\n\n' +
        'The same applies to products: they are sold by the merchant named on each product ' +
        'page ("Sold by", with legal name, VAT number, address and contact details). The ' +
        'sales contract is between you and the merchant.\n\n' +
        'We verify basic provider and merchant details at sign-up but do not certify their ' +
        'qualifications.',
    },
    {
      title: '3. Your account',
      body:
        'You must be at least 15 years old.\n\n' +
        'The details you provide must be accurate and current.\n\n' +
        'You are responsible for keeping your password safe and for activity under your ' +
        'account.\n\n' +
        'One account per person. Accounts may not be transferred.',
    },
    {
      title: '4. Bookings and cancellations',
      body:
        'A booking binds both you and the provider.\n\n' +
        'If you cancel: up to 24 hours before the appointment you get a full refund; within ' +
        'the last 24 hours, 50% is refunded. Once the start time has passed the booking cannot ' +
        'be cancelled. The same rules apply to telehealth sessions.\n\n' +
        'If the provider or we cancel: you always get a full refund.\n\n' +
        'Changing the date or time of a paid appointment yourself: up to 24 hours before it.\n\n' +
        'Paid events: full refund if you cancel your place up to 48 hours before the start; ' +
        'after that the place cannot be cancelled.\n\n' +
        'Times are in Greek time. The refund amount is shown before you confirm a ' +
        'cancellation.\n\n' +
        'Repeated no-shows may lead to account restrictions.',
    },
    {
      title: '5. Buying products',
      body:
        'Each merchant ships its own products separately. Shipping is calculated per ' +
        'merchant and shown before payment; free shipping applies when your purchases from ' +
        'the same merchant exceed the stated threshold.\n\n' +
        'You can follow each shipment (preparing, shipped with tracking number, delivered) in ' +
        'your orders.\n\n' +
        'Right of withdrawal: you may withdraw from a purchase within 14 days of receipt ' +
        'without giving a reason, by informing the merchant or us. The amount is refunded to ' +
        'the same payment method at the latest within 14 days of your notice; the merchant may ' +
        'wait until the product is returned. Items excluded by law (e.g. sealed goods unsealed ' +
        'for hygiene reasons, perishables) are excepted.\n\n' +
        'The legal guarantee and liability for defective products lie with the merchant. You ' +
        'can always contact us too and we will help.',
    },
    {
      title: '6. Payments',
      body:
        'Payments for bookings, orders, telehealth and events are processed by Viva Payments, ' +
        'and subscription payments by Stripe. We do not store card details.\n\n' +
        'Food subscription: billed monthly, for a 12-month term. You can cancel it at any time ' +
        'from your subscriptions. Cancellation takes effect immediately and no further charge ' +
        'is made; the delivery for a month already paid is shipped as normal.\n\n' +
        'Prices include VAT where applicable.\n\n' +
        'We collect payments for bookings and purchases on behalf of the provider or merchant ' +
        'and pay them out after deducting the platform commission. The commission is not ' +
        'charged to you — the price you see is final.',
    },
    {
      title: '7. Provider obligations',
      body:
        'Merchants are additionally bound by the Merchant Agreement (globipet.com/merchant-agreement).\n\n' +
        'Providers must hold the licences and qualifications their activity requires by law.\n\n' +
        'They must accurately state their services, prices and availability.\n\n' +
        'They are responsible for the staff details they enter, including specialties and ' +
        'registration numbers.\n\n' +
        'They are solely liable for the service they deliver.',
    },
    {
      title: '8. User content',
      body:
        'What you post remains yours. You grant us a licence to display it on the platform.\n\n' +
        'Content that is unlawful, offensive, misleading or infringes third-party rights is ' +
        'not permitted.\n\n' +
        'Reviews must reflect genuine experience. You can leave one review for each booking ' +
        'that was completed or paid.\n\n' +
        'Zero tolerance: content that harasses, threatens, insults or bullies, hate speech or ' +
        'violence, sexual content, spam and animal abuse are not permitted.\n\n' +
        'On every post, comment and message you can choose “Report content” or “Block user”. ' +
        'A blocked user is no longer shown to you; you can undo a block in your privacy ' +
        'settings.\n\n' +
        'We review every report within 24 hours. We remove content that breaches these terms ' +
        'and suspend or terminate the account of whoever posted it.',
    },
    {
      title: '9. AI services',
      body:
        'AI features are informational and supportive.\n\n' +
        'They are NOT a veterinary diagnosis and do not replace examination by a vet.\n\n' +
        'If you are concerned about your pet’s health, consult a veterinarian.\n\n' +
        'We are not liable for decisions taken solely on an AI result.',
    },
    {
      title: '10. Medical records',
      body:
        'The record is an organisational tool, not an official medical file.\n\n' +
        'You are responsible for the accuracy of what you enter.\n\n' +
        'We recommend keeping your own copies of important documents.',
    },
    {
      title: '11. Prohibited use',
      body:
        'You may not use the platform for unlawful purposes, attempt to bypass security ' +
        'measures, scrape data automatically, impersonate others, or create false bookings ' +
        'or reviews.',
    },
    {
      title: '12. Termination',
      body:
        'You may delete your account at any time from settings.\n\n' +
        'We may suspend or terminate an account that breaches these terms, with prior notice ' +
        'unless there is serious cause.\n\n' +
        'Outstanding obligations survive termination.',
    },
    {
      title: '13. Liability',
      body:
        'The platform is provided as is. We make reasonable efforts to keep it available and ' +
        'secure, without guaranteeing uninterrupted operation.\n\n' +
        'We are not liable for damage arising from a third party’s service.\n\n' +
        'Nothing in these terms limits rights granted to you by mandatory consumer ' +
        'protection law.',
    },
    {
      title: '14. Changes to these terms',
      body:
        'We will notify you of material changes before they take effect.\n\n' +
        'Continued use after notice means acceptance.',
    },
    {
      title: '15. Governing law',
      body:
        'Greek law applies.\n\n' +
        'The courts of Athens have jurisdiction, without prejudice to your right as a ' +
        'consumer to bring proceedings in the courts of your domicile.\n\n' +
        'For out-of-court settlement you may use the European Commission’s online dispute ' +
        'resolution platform.',
    },
    {
      title: '16. Contact',
      body:
        'GLOBIPET P.C. · VAT 803419330 · GEMI 196535701000\n\n' +
        'legal@globipet.com',
    },
  ],
}

// ═══════════════════════════════════════════════════════════════════════
//  ΣΥΜΒΑΣΗ ΕΜΠΟΡΟΥ — ΠΡΟΣΧΕΔΙΟ (έκδοση 2026-12, lib/merchant.ts στο backend)
//  ΔΕΝ ΣΥΝΙΣΤΑ ΝΟΜΙΚΗ ΣΥΜΒΟΥΛΗ — απαιτεί έλεγχο από νομικό πριν την ένταξη εμπόρων.
//  Αλλαγή ουσίας → νέα MERCHANT_AGREEMENT_VERSION (οι έμποροι αποδέχονται ξανά).
// ═══════════════════════════════════════════════════════════════════════
const merchantEl: LegalDoc = {
  title: 'Σύμβαση Εμπόρου',
  intro:
    'Η σύμβαση αυτή ρυθμίζει τη συνεργασία της GLOBIPET Ι.Κ.Ε. με κάθε επιχείρηση που πωλεί ' +
    'προϊόντα μέσω του GlobiPet («Έμπορος»). Την αποδέχεσαι από τα «Στοιχεία εμπόρου» του ' +
    'λογαριασμού σου, πριν τα προϊόντα σου εμφανιστούν στους πελάτες.',
  sections: [
    {
      title: '1. Αντικείμενο',
      body:
        'Το GlobiPet είναι πλατφόρμα διαμεσολάβησης. Ο Έμπορος καταχωρεί και πωλεί τα δικά του ' +
        'προϊόντα στους χρήστες· η GlobiPet παρέχει την πλατφόρμα, την προβολή, την είσπραξη ' +
        'των πληρωμών και την απόδοσή τους στον Έμπορο.\n\n' +
        'Η σύμβαση πώλησης συνάπτεται απευθείας μεταξύ Εμπόρου και πελάτη. Η GlobiPet δεν είναι ' +
        'πωλητής και δεν αποκτά κυριότητα στα προϊόντα.',
    },
    {
      title: '2. Στοιχεία και επαλήθευση',
      body:
        'Ο Έμπορος δηλώνει ακριβή και επίκαιρα στοιχεία: επωνυμία, ΑΦΜ, ΔΟΥ, αριθμό ΓΕΜΗ, έδρα, ' +
        'νόμιμο εκπρόσωπο, στοιχεία εξυπηρέτησης πελατών και IBAN, και τα ενημερώνει σε κάθε ' +
        'αλλαγή.\n\n' +
        'Η επωνυμία, ο ΑΦΜ, η έδρα και τα στοιχεία επικοινωνίας εμφανίζονται στους πελάτες στη ' +
        'σελίδα κάθε προϊόντος. Ο IBAN δεν εμφανίζεται ποτέ.\n\n' +
        'Η GlobiPet επαληθεύει τα στοιχεία πριν την ενεργοποίηση και μπορεί να ζητήσει ' +
        'δικαιολογητικά. Τα στοιχεία των πωλητών και τα έσοδά τους μέσω της πλατφόρμας ' +
        'δηλώνονται στην ΑΑΔΕ όπως ορίζει η νομοθεσία για τις ψηφιακές πλατφόρμες (DAC7).',
    },
    {
      title: '3. Προϊόντα και καταχωρίσεις',
      body:
        'Ο Έμπορος πωλεί μόνο προϊόντα που επιτρέπεται νόμιμα να πωλεί και διαθέτει τις άδειες ' +
        'που απαιτούνται (π.χ. για κτηνιατρικά φάρμακα ή ζωοτροφές).\n\n' +
        'Οι περιγραφές, οι φωτογραφίες, οι τιμές (με ΦΠΑ) και το απόθεμα πρέπει να είναι ακριβή. ' +
        'Η τιμή έκπτωσης αναγράφεται με τη χαμηλότερη τιμή των προηγούμενων 30 ημερών, όπως ορίζει ' +
        'ο νόμος.\n\n' +
        'Απαγορεύονται παραποιημένα, επικίνδυνα, ανακληθέντα ή παράνομα προϊόντα, καθώς και ζώα. ' +
        'Η GlobiPet μπορεί να αφαιρέσει καταχώριση που παραβιάζει τη σύμβαση ή τον νόμο, ' +
        'ενημερώνοντας τον Έμπορο για τον λόγο.',
    },
    {
      title: '4. Παραγγελίες και αποστολή',
      body:
        'Ο Έμπορος λαμβάνει κάθε πληρωμένη παραγγελία στην καρτέλα «Παραγγελίες», με τη διεύθυνση ' +
        'και το τηλέφωνο του πελάτη, και την αποστέλλει το αργότερο εντός 2 εργάσιμων ημερών.\n\n' +
        'Με την αποστολή δηλώνει τη μεταφορική και τον αριθμό αποστολής, και σημειώνει την ' +
        'παράδοση όταν ολοκληρωθεί. Ο πελάτης ενημερώνεται αυτόματα.\n\n' +
        'Τα μεταφορικά που πληρώνει ο πελάτης αποδίδονται ολόκληρα στον Έμπορο, ο οποίος ' +
        'επιβαρύνεται με το κόστος αποστολής. Όταν η αποστολή είναι δωρεάν για τον πελάτη, το ' +
        'κόστος βαρύνει τον Έμπορο.\n\n' +
        'Αν ένα προϊόν δεν είναι διαθέσιμο, ο Έμπορος ενημερώνει αμέσως τη GlobiPet ώστε να ' +
        'επιστραφεί το ποσό στον πελάτη.',
    },
    {
      title: '5. Υπαναχώρηση, επιστροφές και εγγύηση',
      body:
        'Ο Έμπορος σέβεται το δικαίωμα υπαναχώρησης του καταναλωτή (14 ημέρες από την παραλαβή) ' +
        'και δέχεται τις επιστροφές σύμφωνα με τον νόμο. Τα έξοδα επιστροφής βαρύνουν τον πελάτη, ' +
        'εκτός αν το προϊόν ήταν ελαττωματικό ή λάθος.\n\n' +
        'Ο Έμπορος ευθύνεται για τη νόμιμη εγγύηση, τα ελαττώματα και την ασφάλεια των προϊόντων.\n\n' +
        'Η επιστροφή χρημάτων στον πελάτη γίνεται από τη GlobiPet και συμψηφίζεται με τα ποσά που ' +
        'οφείλονται στον Έμπορο.',
    },
    {
      title: '6. Παραστατικά',
      body:
        'Ο Έμπορος εκδίδει στον πελάτη το νόμιμο παραστατικό πώλησης (απόδειξη ή τιμολόγιο) για τα ' +
        'προϊόντα και τα μεταφορικά, και το διαβιβάζει στο myDATA.\n\n' +
        'Η GlobiPet εκδίδει στον Έμπορο τιμολόγιο παροχής υπηρεσιών για την προμήθειά της.',
    },
    {
      title: '7. Προμήθεια',
      body:
        'Η GlobiPet παρακρατεί προμήθεια ανά κατηγορία προϊόντος, όπως εμφανίζεται στον Έμπορο ' +
        'πριν την αποδοχή της σύμβασης και στις λεπτομέρειες κάθε παραγγελίας. Υπολογίζεται επί ' +
        'της τελικής τιμής πώλησης (μετά από εκπτώσεις) και όχι επί των μεταφορικών.\n\n' +
        'Αλλαγή στα ποσοστά γνωστοποιείται στον Έμπορο τουλάχιστον 15 ημέρες πριν ισχύσει. Ο ' +
        'Έμπορος μπορεί να καταγγείλει τη σύμβαση πριν από την αλλαγή.',
    },
    {
      title: '8. Είσπραξη και απόδοση ποσών',
      body:
        'Η GlobiPet εισπράττει τις πληρωμές των πελατών για λογαριασμό του Εμπόρου μέσω του ' +
        'παρόχου πληρωμών της.\n\n' +
        'Το ποσό κάθε αποστολής (αξία προϊόντων μείον προμήθεια, συν τα μεταφορικά) αποδίδεται ' +
        '14 ημέρες μετά την παράδοση, δηλαδή μετά τη λήξη της περιόδου υπαναχώρησης, με ' +
        'τραπεζική μεταφορά στον IBAN του Εμπόρου. Αν δεν σημειωθεί παράδοση, θεωρείται ότι ' +
        'έγινε 7 ημέρες μετά την αποστολή.\n\n' +
        'Ο Έμπορος βλέπει ανά πάσα στιγμή τα ποσά σε αναμονή, τα ποσά προς απόδοση και το ' +
        'ιστορικό των αποδόσεων στην καρτέλα «Αποδόσεις».',
    },
    {
      title: '9. Κατάταξη στην πλατφόρμα',
      body:
        'Η σειρά εμφάνισης των προϊόντων εξαρτάται από την επιλογή του πελάτη (προτεινόμενα, ' +
        'βαθμολογία, νεότερα, τιμή) και από τις αξιολογήσεις. Προβολή έναντι αμοιβής ' +
        'επισημαίνεται ως τέτοια.',
    },
    {
      title: '10. Αναστολή και λύση',
      body:
        'Η GlobiPet μπορεί να αναστείλει ή να περιορίσει τις πωλήσεις του Εμπόρου μόνο για ' +
        'σοβαρό λόγο (π.χ. παράβαση της σύμβασης ή του νόμου, επανειλημμένα παράπονα πελατών), ' +
        'γνωστοποιώντας γραπτώς τον λόγο.\n\n' +
        'Κάθε μέρος μπορεί να λύσει τη σύμβαση με προειδοποίηση 30 ημερών. Οι εκκρεμείς ' +
        'παραγγελίες ολοκληρώνονται και τα οφειλόμενα ποσά αποδίδονται κανονικά.',
    },
    {
      title: '11. Παράπονα',
      body:
        'Ο Έμπορος μπορεί να υποβάλει παράπονο για οποιοδήποτε θέμα της συνεργασίας στο ' +
        'merchants@globipet.com. Απαντάμε εντός 10 εργάσιμων ημερών, με αιτιολόγηση.',
    },
    {
      title: '12. Προσωπικά δεδομένα',
      body:
        'Ο Έμπορος χρησιμοποιεί τα στοιχεία του πελάτη (όνομα, διεύθυνση, τηλέφωνο) μόνο για την ' +
        'εκτέλεση της παραγγελίας και την εξυπηρέτησή του, και όχι για διαφήμιση χωρίς ' +
        'συγκατάθεση. Τα προστατεύει με κατάλληλα μέτρα και τα διαγράφει όταν δεν χρειάζονται.',
    },
    {
      title: '13. Ευθύνη',
      body:
        'Ο Έμπορος ευθύνεται για τα προϊόντα του και αποζημιώνει τη GlobiPet για αξιώσεις τρίτων ' +
        'που οφείλονται σε δική του παράβαση. Η GlobiPet ευθύνεται για τη σωστή λειτουργία της ' +
        'πλατφόρμας και την απόδοση των ποσών που εισέπραξε.',
    },
    {
      title: '14. Εφαρμοστέο δίκαιο',
      body:
        'Εφαρμόζεται το ελληνικό δίκαιο. Αρμόδια είναι τα δικαστήρια Αθηνών.\n\n' +
        'GLOBIPET Ι.Κ.Ε. · ΑΦΜ 803419330 · ΓΕΜΗ 196535701000 · merchants@globipet.com',
    },
  ],
}

const merchantEn: LegalDoc = {
  title: 'Merchant Agreement',
  intro:
    'This agreement governs the cooperation between GLOBIPET P.C. and each business selling ' +
    'products through GlobiPet (the "Merchant"). You accept it from "Merchant details" in your ' +
    'account, before your products are shown to customers.',
  sections: [
    {
      title: '1. Subject',
      body:
        'GlobiPet is an intermediary platform. The Merchant lists and sells its own products to ' +
        'users; GlobiPet provides the platform, visibility, payment collection and payout to the ' +
        'Merchant.\n\n' +
        'The sales contract is concluded directly between the Merchant and the customer. GlobiPet ' +
        'is not the seller and does not acquire ownership of the products.',
    },
    {
      title: '2. Details and verification',
      body:
        'The Merchant provides accurate and current details: legal name, VAT number, tax office, ' +
        'GEMI number, registered address, legal representative, customer service contacts and ' +
        'IBAN, and updates them whenever they change.\n\n' +
        'The legal name, VAT number, address and contact details are shown to customers on each ' +
        'product page. The IBAN is never shown.\n\n' +
        'GlobiPet verifies the details before activation and may request supporting documents. ' +
        'Seller details and their income through the platform are reported to the Greek tax ' +
        'authority as required by the rules on digital platforms (DAC7).',
    },
    {
      title: '3. Products and listings',
      body:
        'The Merchant sells only products it may lawfully sell and holds any required licences ' +
        '(e.g. for veterinary medicines or feed).\n\n' +
        'Descriptions, photos, prices (incl. VAT) and stock must be accurate. A sale price is ' +
        'shown with the lowest price of the previous 30 days, as required by law.\n\n' +
        'Counterfeit, dangerous, recalled or illegal products, and live animals, are prohibited. ' +
        'GlobiPet may remove a listing that breaches this agreement or the law, informing the ' +
        'Merchant of the reason.',
    },
    {
      title: '4. Orders and shipping',
      body:
        'The Merchant receives every paid order in the "Orders" tab, with the customer’s address ' +
        'and phone, and ships it within 2 working days at the latest.\n\n' +
        'On shipping it enters the carrier and tracking number, and marks delivery once ' +
        'completed. The customer is notified automatically.\n\n' +
        'Shipping fees paid by the customer are paid out in full to the Merchant, who bears the ' +
        'cost of shipping. When shipping is free for the customer, the cost is borne by the ' +
        'Merchant.\n\n' +
        'If a product is unavailable, the Merchant informs GlobiPet immediately so the customer ' +
        'can be refunded.',
    },
    {
      title: '5. Withdrawal, returns and guarantee',
      body:
        'The Merchant respects the consumer’s right of withdrawal (14 days from receipt) and ' +
        'accepts returns as required by law. Return costs are borne by the customer unless the ' +
        'product was defective or wrong.\n\n' +
        'The Merchant is liable for the legal guarantee, defects and product safety.\n\n' +
        'Refunds to customers are made by GlobiPet and set off against amounts owed to the ' +
        'Merchant.',
    },
    {
      title: '6. Invoicing',
      body:
        'The Merchant issues the customer the legal sales document (receipt or invoice) for the ' +
        'products and shipping, and transmits it to myDATA.\n\n' +
        'GlobiPet issues the Merchant an invoice for its commission.',
    },
    {
      title: '7. Commission',
      body:
        'GlobiPet withholds a commission per product category, as shown to the Merchant before ' +
        'accepting this agreement and in the details of every order. It is calculated on the ' +
        'final sale price (after discounts) and not on shipping.\n\n' +
        'Changes to the rates are notified to the Merchant at least 15 days before they apply. ' +
        'The Merchant may terminate the agreement before the change.',
    },
    {
      title: '8. Collection and payout',
      body:
        'GlobiPet collects customer payments on behalf of the Merchant through its payment ' +
        'provider.\n\n' +
        'The amount of each shipment (product value minus commission, plus shipping) is paid ' +
        'out 14 days after delivery — after the withdrawal period — by bank transfer to the ' +
        'Merchant’s IBAN. If delivery is not marked, it is deemed to have occurred 7 days after ' +
        'shipping.\n\n' +
        'The Merchant can see pending amounts, amounts ready for payout and payout history at ' +
        'any time in the "Payouts" tab.',
    },
    {
      title: '9. Ranking',
      body:
        'The order in which products are shown depends on the customer’s choice (featured, ' +
        'rating, newest, price) and on reviews. Paid promotion is labelled as such.',
    },
    {
      title: '10. Suspension and termination',
      body:
        'GlobiPet may suspend or restrict the Merchant’s sales only for a serious reason (e.g. ' +
        'breach of this agreement or the law, repeated customer complaints), stating the reason ' +
        'in writing.\n\n' +
        'Either party may terminate the agreement with 30 days’ notice. Pending orders are ' +
        'completed and amounts owed are paid out as normal.',
    },
    {
      title: '11. Complaints',
      body:
        'The Merchant may raise a complaint on any aspect of the cooperation at ' +
        'merchants@globipet.com. We reply within 10 working days, with reasons.',
    },
    {
      title: '12. Personal data',
      body:
        'The Merchant uses customer details (name, address, phone) only to fulfil the order and ' +
        'serve the customer, and not for marketing without consent. It protects them with ' +
        'appropriate measures and deletes them when no longer needed.',
    },
    {
      title: '13. Liability',
      body:
        'The Merchant is liable for its products and indemnifies GlobiPet against third-party ' +
        'claims caused by its own breach. GlobiPet is liable for the proper operation of the ' +
        'platform and the payout of amounts it collected.',
    },
    {
      title: '14. Governing law',
      body:
        'Greek law applies. The courts of Athens have jurisdiction.\n\n' +
        'GLOBIPET P.C. · VAT 803419330 · GEMI 196535701000 · merchants@globipet.com',
    },
  ],
}


// ═══════════════════════════════════════════════════════════════════════

const DOCS = {
  el: { privacy: privacyEl, terms: termsEl, merchant: merchantEl },
  en: { privacy: privacyEn, terms: termsEn, merchant: merchantEn },
}

/**
 * Επιστρέφει το νομικό κείμενο στη γλώσσα του χρήστη.
 * Γλώσσες χωρίς επίσημη μετάφραση πέφτουν στα αγγλικά — ποτέ σε κενό.
 */
export function getLegalDoc(kind: 'privacy' | 'terms' | 'merchant', lang?: string): LegalDoc {
  const code = (lang || 'el').slice(0, 2).toLowerCase()
  const set = (DOCS as any)[code] || DOCS.en
  return set[kind]
}
