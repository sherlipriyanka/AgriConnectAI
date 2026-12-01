import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'

export const LANGUAGE_OPTIONS = [
  { code: 'en', label: 'English', nativeName: 'English', speechLocale: 'en-IN' },
  { code: 'hi', label: 'Hindi', nativeName: 'हिन्दी', speechLocale: 'hi-IN' },
  { code: 'kn', label: 'Kannada', nativeName: 'ಕನ್ನಡ', speechLocale: 'kn-IN' },
  { code: 'te', label: 'Telugu', nativeName: 'తెలుగు', speechLocale: 'te-IN' },
  { code: 'ta', label: 'Tamil', nativeName: 'தமிழ்', speechLocale: 'ta-IN' },
  { code: 'mr', label: 'Marathi', nativeName: 'मराठी', speechLocale: 'mr-IN' },
  { code: 'gu', label: 'Gujarati', nativeName: 'ગુજરાતી', speechLocale: 'gu-IN' },
  { code: 'pa', label: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', speechLocale: 'pa-IN' },
  { code: 'bn', label: 'Bengali', nativeName: 'বাংলা', speechLocale: 'bn-IN' },
  { code: 'ml', label: 'Malayalam', nativeName: 'മലയാളം', speechLocale: 'ml-IN' },
  { code: 'or', label: 'Odia', nativeName: 'ଓଡ଼ିଆ', speechLocale: 'or-IN' },
  { code: 'as', label: 'Assamese', nativeName: 'অসমীয়া', speechLocale: 'as-IN' },
  { code: 'ur', label: 'Urdu', nativeName: 'اردو', speechLocale: 'ur-IN' },
  { code: 'sa', label: 'Sanskrit', nativeName: 'संस्कृतम्', speechLocale: 'sa-IN' },
  { code: 'mai', label: 'Maithili', nativeName: 'मैथिली', speechLocale: 'hi-IN' },
  { code: 'kok', label: 'Konkani', nativeName: 'कोंकणी', speechLocale: 'kok-IN' },
  { code: 'ne', label: 'Nepali', nativeName: 'नेपाली', speechLocale: 'ne-NP' },
  { code: 'sd', label: 'Sindhi', nativeName: 'سنڌي', speechLocale: 'sd-IN' },
  { code: 'ks', label: 'Kashmiri', nativeName: 'کٲشُر', speechLocale: 'ks-IN' },
  { code: 'doi', label: 'Dogri', nativeName: 'डोगरी', speechLocale: 'hi-IN' },
  { code: 'mni', label: 'Manipuri', nativeName: 'মৈতৈলোন্', speechLocale: 'bn-IN' },
  { code: 'brx', label: 'Bodo', nativeName: 'बर’', speechLocale: 'as-IN' },
  { code: 'sat', label: 'Santali', nativeName: 'ᱥᱟᱱᱛᱟᱲᱤ', speechLocale: 'hi-IN' },
]

const LANG_KEY = 'agri_lang'

export const getLanguageCode = (value) => {
  if (!value) return 'en'
  const match = LANGUAGE_OPTIONS.find((l) => l.code === value || l.label === value)
  return match ? match.code : 'en'
}

const getInitialLanguage = () => {
  const saved = localStorage.getItem(LANG_KEY)
  if (saved) return getLanguageCode(saved)
  try {
    const user = JSON.parse(localStorage.getItem('user'))
    return getLanguageCode(user?.language)
  } catch {
    return 'en'
  }
}

const resources = {
  en: {
    translation: {
      appTitle: 'AgriConnect AI',
      nav: {
        home: 'Home',
        marketplace: 'Marketplace',
        bidding: 'Live Bidding',
        insights: 'Market Insights',
        farmer: 'Farmer',
        buyer: 'Buyer',
        wallet: 'Wallet',
        store: 'Store',
        admin: 'Admin',
        login: 'Login',
        logout: 'Log out',
      },
      home: {
        badge: 'Direct Farm-to-Buyer Platform',
        headline: 'Sell crops directly. Bid transparently.',
        subtitle:
          'AgriConnect AI connects farmers and buyers with live crop auctions, APMC price intelligence, prepaid wallet settlements, and reward-backed farm supplies.',
        ctaRegister: 'Login / Register free',
        ctaDashboard: 'Go to {{role}} dashboard',
        ctaAuctions: 'Explore live auctions',
        ctaInsights: 'View AI market insights',
        statsLive: 'Live listings',
        statsBids: 'Total bids',
        statsTrades: 'Completed trades',
        statsUsers: 'Registered users',
        modulesHeading: 'Platform modules',
      },
      login: {
        tagline: 'Register free. Sell directly. No middlemen.',
        farmer: '🌾 Farmer',
        buyer: '🛒 Buyer',
        fullName: 'Full name',
        mobilePlaceholder: 'Mobile number',
        sendOtp: 'Send OTP',
        verifyOtp: 'Verify OTP & Continue',
        enterOtp: 'Enter OTP',
        freeNote: '✔ Farmer registration is 100% free',
        errMobile: 'Enter a valid 10-digit mobile number',
        errOtp: 'Invalid verification code. Please enter the 4-digit OTP sent to your mobile.',
      },
      dashboard: {
        welcome: 'Welcome, {{name}}',
        listCrop: 'List your crop',
        myListings: 'My listings & live bids',
        liveAuctions: 'Live auctions',
        wonPurchases: 'Won purchases',
        bid: 'Bid',
        accept: 'Accept',
        sold: 'SOLD',
        live: 'LIVE',
      },
      insights: {
        title: 'AI Market Intelligence 📊',
        subtitle: 'Mandi price comparison, demand trends & AI price forecast ({{region}})',
        recommendedMarket: 'Recommended Market',
        demand: 'Demand',
        priceComparison: 'Market Price Comparison (₹/qtl)',
        forecastTitle: '6-Month History & AI Forecast (₹/qtl)',
        forecastHint: 'Dashed segment shows next-month predicted movement',
        sourceNote: 'Market data modeled from Agmarknet / eNAM public price benchmarks.',
        best: '★ Best',
      },
    },
  },
  hi: {
    translation: {
      appTitle: 'AgriConnect AI',
      nav: {
        home: 'होम',
        marketplace: 'बाज़ार',
        bidding: 'लाइव बोली',
        insights: 'बाज़ार जानकारी',
        farmer: 'किसान',
        buyer: 'खरीदार',
        wallet: 'वॉलेट',
        store: 'स्टोर',
        admin: 'एडमिन',
        login: 'लॉगिन',
        logout: 'लॉग आउट',
      },
      home: {
        badge: 'सीधा किसान-से-खरीदार मंच',
        headline: 'सीधे फसल बेचें। पारदर्शी बोली लगाएं।',
        subtitle:
          'AgriConnect AI किसानों और खरीदारों को लाइव फसल नीलामी, APMC मूल्य जानकारी, प्रीपेड वॉलेट भुगतान और रिवॉर्ड-आधारित कृषि सामग्री से जोड़ता है।',
        ctaRegister: 'मुफ़्त लॉगिन / पंजीकरण',
        ctaDashboard: '{{role}} डैशबोर्ड पर जाएं',
        ctaAuctions: 'लाइव नीलामी देखें',
        ctaInsights: 'AI बाज़ार जानकारी देखें',
        statsLive: 'लाइव लिस्टिंग',
        statsBids: 'कुल बोलियाँ',
        statsTrades: 'पूर्ण सौदे',
        statsUsers: 'पंजीकृत उपयोगकर्ता',
        modulesHeading: 'प्लेटफ़ॉर्म मॉड्यूल',
      },
      login: {
        tagline: 'मुफ़्त पंजीकरण करें। सीधे बेचें। कोई बिचौलिया नहीं।',
        farmer: '🌾 किसान',
        buyer: '🛒 खरीदार',
        fullName: 'पूरा नाम',
        mobilePlaceholder: 'मोबाइल नंबर',
        sendOtp: 'OTP भेजें',
        verifyOtp: 'OTP सत्यापित करें और आगे बढ़ें',
        enterOtp: 'OTP दर्ज करें',
        freeNote: '✔ किसान पंजीकरण 100% मुफ़्त है',
        errMobile: 'मान्य 10-अंकीय मोबाइल नंबर दर्ज करें',
        errOtp: 'गलत OTP। डेमो के लिए 1234 उपयोग करें',
      },
      dashboard: {
        welcome: 'स्वागत है, {{name}}',
        listCrop: 'अपनी फसल सूचीबद्ध करें',
        myListings: 'मेरी लिस्टिंग और लाइव बोलियाँ',
        liveAuctions: 'लाइव नीलामी',
        wonPurchases: 'जीते हुए सौदे',
        bid: 'बोली लगाएं',
        accept: 'स्वीकार करें',
        sold: 'बिक गया',
        live: 'लाइव',
      },
      insights: {
        title: 'AI बाज़ार बुद्धिमत्ता 📊',
        subtitle: 'मंडी भाव तुलना, मांग रुझान और AI मूल्य पूर्वानुमान ({{region}})',
        recommendedMarket: 'अनुशंसित मंडी',
        demand: 'मांग',
        priceComparison: 'मंडी भाव तुलना (₹/क्विंटल)',
        forecastTitle: '6-माह इतिहास और AI पूर्वानुमान (₹/क्विंटल)',
        forecastHint: 'डैश रेखा अगले महीने के अनुमानित बदलाव को दर्शाती है',
        sourceNote: 'Agmarknet / eNAM सार्वजनिक मूल्य मानकों पर आधारित बाज़ार डेटा।',
        best: '★ सर्वश्रेष्ठ',
      },
    },
  },
  kn: {
    translation: {
      appTitle: 'AgriConnect AI',
      nav: {
        home: 'ಮುಖಪುಟ',
        marketplace: 'ಮಾರುಕಟ್ಟೆ',
        bidding: 'ನೇರ ಬಿಡ್ಡಿಂಗ್',
        insights: 'ಮಾರುಕಟ್ಟೆ ಮಾಹಿತಿ',
        farmer: 'ರೈತ',
        buyer: 'ಖರೀದಿದಾರ',
        wallet: 'ವ್ಯಾಲೆಟ್',
        store: 'ಅಂಗಡಿ',
        admin: 'ನಿರ್ವಾಹಕ',
        login: 'ಲಾಗಿನ್',
        logout: 'ಲಾಗ್ ಔಟ್',
      },
      home: {
        badge: 'ನೇರ ರೈತ-ಖರೀದಿದಾರ ವೇದಿಕೆ',
        headline: 'ಬೆಳೆಗಳನ್ನು ನೇರವಾಗಿ ಮಾರಿ. ಪಾರದರ್ಶಕವಾಗಿ ಬಿಡ್ ಮಾಡಿ.',
        subtitle:
          'AgriConnect AI ರೈತರು ಮತ್ತು ಖರೀದಿದಾರರನ್ನು ನೇರ ಬೆಳೆ ಹರಾಜು, APMC ದರ ವಿಶ್ಲೇಷಣೆ, ಪ್ರೀಪೇಯ್ಡ್ ವ್ಯಾಲೆಟ್ ಮತ್ತು ಕೃಷಿ ಅಂಗಡಿಯೊಂದಿಗೆ ಸಂಪರ್ಕಿಸುತ್ತದೆ.',
        ctaRegister: 'ಉಚಿತ ಲಾಗಿನ್ / ನೋಂದಣಿ',
        ctaDashboard: '{{role}} ಡ್ಯಾಶ್‌ಬೋರ್ಡ್‌ಗೆ ಹೋಗಿ',
        ctaAuctions: 'ನೇರ ಹರಾಜು ನೋಡಿ',
        ctaInsights: 'AI ಮಾರುಕಟ್ಟೆ ಮಾಹಿತಿ ನೋಡಿ',
        statsLive: 'ನೇರ ಪಟ್ಟಿಗಳು',
        statsBids: 'ಒಟ್ಟು ಬಿಡ್‌ಗಳು',
        statsTrades: 'ಪೂರ್ಣಗೊಂಡ ವ್ಯಾಪಾರಗಳು',
        statsUsers: 'ನೋಂದಾಯಿತ ಬಳಕೆದಾರರು',
        modulesHeading: 'ವೇದಿಕೆ ವಿಭಾಗಗಳು',
      },
      login: {
        tagline: 'ಉಚಿತವಾಗಿ ನೋಂದಾಯಿಸಿ. ನೇರವಾಗಿ ಮಾರಿ. ಮಧ್ಯವರ್ತಿಗಳಿಲ್ಲ.',
        farmer: '🌾 ರೈತ',
        buyer: '🛒 ಖರೀದಿದಾರ',
        fullName: 'ಪೂರ್ಣ ಹೆಸರು',
        mobilePlaceholder: 'ಮೊಬೈಲ್ ಸಂಖ್ಯೆ',
        sendOtp: 'OTP ಕಳುಹಿಸಿ',
        verifyOtp: 'OTP ಪರಿಶೀಲಿಸಿ ಮತ್ತು ಮುಂದುವರಿಸಿ',
        enterOtp: 'OTP ನಮೂದಿಸಿ',
        freeNote: '✔ ರೈತರ ನೋಂದಣಿ 100% ಉಚಿತವಾಗಿದೆ',
        errMobile: 'ಮಾನ್ಯವಾದ 10 ಅಂಕಿಯ ಮೊಬೈಲ್ ಸಂಖ್ಯೆಯನ್ನು ನಮೂದಿಸಿ',
        errOtp: 'ತಪ್ಪು OTP. ಡೆಮೋಗೆ 1234 ಬಳಸಿ',
      },
      dashboard: {
        welcome: 'ಸ್ವಾಗತ, {{name}}',
        listCrop: 'ನಿಮ್ಮ ಬೆಳೆಯನ್ನು ಪಟ್ಟಿ ಮಾಡಿ',
        myListings: 'ನನ್ನ ಪಟ್ಟಿಗಳು ಮತ್ತು ನೇರ ಬಿಡ್‌ಗಳು',
        liveAuctions: 'ನೇರ ಹರಾಜುಗಳು',
        wonPurchases: 'ಗೆದ್ದ ಖರೀದಿಗಳು',
        bid: 'ಬಿಡ್',
        accept: 'ಒಪ್ಪಿ',
        sold: 'ಮಾರಾಟವಾಗಿದೆ',
        live: 'ನೇರ',
      },
      insights: {
        title: 'AI ಮಾರುಕಟ್ಟೆ ಬುದ್ಧಿಮತ್ತೆ 📊',
        subtitle: 'ಮಂಡಿ ದರ ಹೋಲಿಕೆ, ಬೇಡಿಕೆ ಮತ್ತು AI ದರ ಮುನ್ಸೂಚನೆ ({{region}})',
        recommendedMarket: 'ಶಿಫಾರಸು ಮಾಡಿದ ಮಾರುಕಟ್ಟೆ',
        demand: 'ಬೇಡಿಕೆ',
        priceComparison: 'ಮಾರುಕಟ್ಟೆ ದರ ಹೋಲಿಕೆ (₹/ಕ್ವಿಂಟಾಲ್)',
        forecastTitle: '6-ತಿಂಗಳ ಇತಿಹಾಸ ಮತ್ತು AI ಮುನ್ಸೂಚನೆ (₹/ಕ್ವಿಂಟಾಲ್)',
        forecastHint: 'ಚುಕ್ಕೆ ರೇಖೆಯು ಮುಂದಿನ ತಿಂಗಳ ಅಂದಾಜು ಚಲನೆಯನ್ನು ತೋರಿಸುತ್ತದೆ',
        sourceNote: 'Agmarknet / eNAM ಸಾರ್ವಜನಿಕ ದರ ಮಾನದಂಡಗಳಿಂದ ರೂಪಿಸಿದ ಡೇಟಾ.',
        best: '★ ಉತ್ತಮ',
      },
    },
  },
  te: {
    translation: {
      nav: {
        home: 'హోమ్',
        marketplace: 'మార్కెట్',
        bidding: 'లైవ్ బిడ్డింగ్',
        insights: 'మార్కెట్ విశ్లేషణ',
        farmer: 'రైతు',
        buyer: 'కొనుగోలుదారు',
        wallet: 'వాలెట్',
        store: 'స్టోర్',
        admin: 'అడ్మిన్',
        login: 'లాగిన్',
        logout: 'లాగ్ అవుట్',
      },
      home: {
        badge: 'నేరుగా రైతు-కొనుగోలుదారు వేదిక',
        headline: 'పంటలను నేరుగా అమ్మండి. పారదర్శకంగా బిడ్ చేయండి.',
        ctaRegister: 'ఉచిత లాగిన్ / నమోదు',
        ctaAuctions: 'లైవ్ వేలం చూడండి',
        ctaInsights: 'AI మార్కెట్ సమాచారం',
      },
      login: {
        tagline: 'ఉచితంగా నమోదు చేసుకోండి. నేరుగా అమ్మండి. మధ్యవర్తులు లేరు.',
        farmer: '🌾 రైతు',
        buyer: '🛒 కొనుగోలుదారు',
        fullName: 'పూర్తి పేరు',
        mobilePlaceholder: 'మొబైల్ నంబర్',
        sendOtp: 'OTP పంపండి',
        verifyOtp: 'OTP నిర్ధారించి కొనసాగండి',
        freeNote: '✔ రైతు నమోదు 100% ఉచితం',
      },
      insights: {
        title: 'AI మార్కెట్ మేధస్సు 📊',
        recommendedMarket: 'సూచించిన మార్కెట్',
        demand: 'డిమాండ్',
        priceComparison: 'మార్కెట్ ధరల పోలిక (₹/క్వింటాల్)',
        forecastTitle: '6-నెలల చరిత్ర & AI అంచనా (₹/క్వింటాల్)',
      },
    },
  },
  ta: {
    translation: {
      nav: {
        home: 'முகப்பு',
        marketplace: 'சந்தை',
        bidding: 'நேரடி ஏலம்',
        insights: 'சந்தை தகவல்',
        farmer: 'விவசாயி',
        buyer: 'வாங்குபவர்',
        wallet: 'வாலெட்',
        store: 'கடை',
        admin: 'நிர்வாகி',
        login: 'உள்நுழைக',
        logout: 'வெளியேறு',
      },
      home: {
        badge: 'நேரடி விவசாயி-வாங்குபவர் தளம்',
        headline: 'பயிர்களை நேரடியாக விற்கவும். வெளிப்படையாக ஏலம் விடவும்.',
        ctaRegister: 'இலவச உள்நுழைவு / பதிவு',
        ctaAuctions: 'நேரடி ஏலங்களைக் காண்க',
        ctaInsights: 'AI சந்தை தகவல்',
      },
      login: {
        tagline: 'இலவசமாகப் பதிவு செய்யுங்கள். நேரடியாக விற்கவும். இடைத்தரகர்கள் இல்லை.',
        farmer: '🌾 விவசாயி',
        buyer: '🛒 வாங்குபவர்',
        fullName: 'முழு பெயர்',
        mobilePlaceholder: 'கைபேசி எண்',
        sendOtp: 'OTP அனுப்பு',
        verifyOtp: 'OTP சரிபார்த்து தொடரவும்',
        freeNote: '✔ விவசாயி பதிவு 100% இலவசம்',
      },
      insights: {
        title: 'AI சந்தை நுண்ணறிவு 📊',
        recommendedMarket: 'பரிந்துரைக்கப்பட்ட சந்தை',
        demand: 'தேவை',
        priceComparison: 'சந்தை விலை ஒப்பீடு (₹/குவிண்டால்)',
        forecastTitle: '6-மாத வரலாறு & AI கணிப்பு (₹/குவிண்டால்)',
      },
    },
  },
  mr: {
    translation: {
      nav: {
        home: 'मुख्यपृष्ठ',
        marketplace: 'बाजारपेठ',
        bidding: 'थेट बोली',
        insights: 'बाजार माहिती',
        farmer: 'शेतकरी',
        buyer: 'खरेदीदार',
        wallet: 'वॉलेट',
        store: 'स्टोअर',
        admin: 'अॅडमिन',
        login: 'लॉगिन',
        logout: 'लॉग आउट',
      },
      home: {
        badge: 'थेट शेतकरी-ते-खरेदीदार मंच',
        headline: 'पिके थेट विका. पारदर्शक बोली लावा.',
        ctaRegister: 'मोफत लॉगिन / नोंदणी',
        ctaAuctions: 'थेट लिलाव पहा',
        ctaInsights: 'AI बाजार माहिती पहा',
      },
      login: {
        tagline: 'मोफत नोंदणी करा. थेट विका. मध्यस्थ नाहीत.',
        farmer: '🌾 शेतकरी',
        buyer: '🛒 खरेदीदार',
        fullName: 'पूर्ण नाव',
        mobilePlaceholder: 'मोबाईल नंबर',
        sendOtp: 'OTP पाठवा',
        verifyOtp: 'OTP तपासा आणि पुढे जा',
        freeNote: '✔ शेतकरी नोंदणी 100% मोफत आहे',
      },
      insights: {
        title: 'AI बाजार बुद्धिमत्ता 📊',
        recommendedMarket: 'शिफारस केलेली बाजारपेठ',
        demand: 'मागणी',
        priceComparison: 'बाजार भाव तुलना (₹/क्विंटल)',
        forecastTitle: '६-महिन्यांचा इतिहास आणि AI अंदाज (₹/क्विंटल)',
      },
    },
  },
  ml: {
    translation: {
      nav: { home: 'ഹോം', marketplace: 'വിപണി', bidding: 'തത്സമയ ലേലം', insights: 'വിപണി വിവരം', farmer: 'കർഷകൻ', buyer: 'വാങ്ങുന്നയാൾ', wallet: 'വാലറ്റ്', store: 'സ്റ്റോർ', admin: 'അഡ്മിൻ', login: 'ലോഗിൻ', logout: 'ലോഗ് ഔട്ട്' },
      home: { headline: 'വിളകൾ നേരിട്ട് വിൽക്കൂ. സുതാര്യമായി ലേലം വിളിക്കൂ.', ctaRegister: 'സൗജന്യ ലോഗിൻ / രജിസ്റ്റർ' },
      login: { farmer: '🌾 കർഷകൻ', buyer: '🛒 വാങ്ങുന്നയാൾ', sendOtp: 'OTP അയയ്ക്കുക' },
    },
  },
  gu: {
    translation: {
      nav: { home: 'હોમ', marketplace: 'બજાર', bidding: 'લાઇવ બોલી', insights: 'બજાર માહિતી', farmer: 'ખેડૂત', buyer: 'ખરીદનાર', wallet: 'વૉલેટ', store: 'સ્ટોર', admin: 'એડમિન', login: 'લૉગિન', logout: 'લૉગ આઉટ' },
      home: { headline: 'પાક સીધો વેચો. પારદર્શક બોલી લગાવો.', ctaRegister: 'મફત લૉગિન / નોંધણી' },
      login: { farmer: '🌾 ખેડૂત', buyer: '🛒 ખરીદનાર', sendOtp: 'OTP મોકલો' },
    },
  },
  pa: {
    translation: {
      nav: { home: 'ਹੋਮ', marketplace: 'ਮਾਰਕੀਟ', bidding: 'ਲਾਈਵ ਬੋਲੀ', insights: 'ਮਾਰਕੀਟ ਜਾਣਕਾਰੀ', farmer: 'ਕਿਸਾਨ', buyer: 'ਖਰੀਦਦਾਰ', wallet: 'ਵਾਲਿਟ', store: 'ਸਟੋਰ', admin: 'ਐਡਮਿਨ', login: 'ਲੌਗਇਨ', logout: 'ਲੌਗ ਆਊਟ' },
      home: { headline: 'ਫ਼ਸਲਾਂ ਸਿੱਧੀਆਂ ਵੇਚੋ। ਪਾਰਦਰਸ਼ੀ ਬੋਲੀ ਲਗਾਓ।', ctaRegister: 'ਮੁਫ਼ਤ ਲੌਗਇਨ / ਰਜਿਸਟਰ' },
      login: { farmer: '🌾 ਕਿਸਾਨ', buyer: '🛒 ਖਰੀਦਦਾਰ', sendOtp: 'OTP ਭੇਜੋ' },
    },
  },
  bn: {
    translation: {
      nav: { home: 'হোম', marketplace: 'বাজার', bidding: 'লাইভ বিডিং', insights: 'বাজার তথ্য', farmer: 'কৃষক', buyer: 'ক্রেতা', wallet: 'ওয়ালেট', store: 'স্টোর', admin: 'অ্যাডমিন', login: 'লগইন', logout: 'লগ আউট' },
      home: { headline: 'সরাসরি ফসল বিক্রি করুন। স্বচ্ছভাবে বিড করুন।', ctaRegister: 'বিনামূল্যে লগইন / নিবন্ধন' },
      login: { farmer: '🌾 কৃষক', buyer: '🛒 ক্রেতা', sendOtp: 'OTP পাঠান' },
    },
  },
  or: {
    translation: {
      nav: { home: 'ହୋମ୍', marketplace: 'ବଜାର', bidding: 'ଲାଇଭ୍ ବିଡିଂ', insights: 'ବଜାର ତଥ୍ୟ', farmer: 'କୃଷକ', buyer: 'କ୍ରେତା', wallet: 'ୱାଲେଟ୍', store: 'ଷ୍ଟୋର୍', admin: 'ଆଡମିନ୍', login: 'ଲଗଇନ୍', logout: 'ଲଗ୍ ଆଉଟ୍' },
      home: { headline: 'ସିଧାସଳଖ ଫସଲ ବିକ୍ରି କରନ୍ତୁ। ସ୍ୱଚ୍ଛ ଭାବରେ ବିଡ୍ କରନ୍ତୁ।', ctaRegister: 'ମାଗଣା ଲଗଇନ୍ / ପଞ୍ଜୀକରଣ' },
      login: { farmer: '🌾 କୃଷକ', buyer: '🛒 କ୍ରେତା', sendOtp: 'OTP ପଠାନ୍ତୁ' },
    },
  },
  ur: {
    translation: {
      nav: { home: 'ہوم', marketplace: 'مارکیٹ', bidding: 'لائیو بولی', insights: 'مارکیٹ معلومات', farmer: 'کسان', buyer: 'خریدار', wallet: 'والیٹ', store: 'اسٹور', admin: 'ایڈمن', login: 'لاگ ان', logout: 'لاگ آؤٹ' },
      home: { headline: 'فصلیں براہ راست بیچیں۔ شفاف بولی لگائیں۔', ctaRegister: 'مفت لاگ ان / رجسٹریشن' },
      login: { farmer: '🌾 کسان', buyer: '🛒 خریدار', sendOtp: 'OTP بھیجیں' },
    },
  },
}

i18n.use(initReactI18next).init({
  resources,
  lng: getInitialLanguage(),
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
})

export const setAppLanguage = (value) => {
  const code = getLanguageCode(value)
  localStorage.setItem(LANG_KEY, code)
  i18n.changeLanguage(code)
}

export default i18n
