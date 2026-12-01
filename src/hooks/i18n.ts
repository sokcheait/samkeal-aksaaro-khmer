import { useSyncExternalStore } from 'react';

export type Lang = 'km' | 'en';
export const LANGS: { id: Lang; label: string }[] = [
  { id: 'km', label: 'ខ្មែរ' },
  { id: 'en', label: 'English' },
];

const en = {
    'app.name': 'Khmer OCR',
    'header.lang': 'Language',

    'login.title': 'Sign in',
    'login.subtitle': 'Enter your e-mail and password.',
    'login.headline': 'Welcome back.',
    'login.intro': 'Sign in to keep scanning ID cards and passports.',
    'login.email': 'E-mail',
    'login.password': 'Password',
    'login.show': 'Show',
    'login.hide': 'Hide',
    'login.remember': 'Stay signed in on this device',
    'login.submit': 'Sign in',
    'login.busy': 'Signing in…',
    'login.missing': 'Enter your e-mail and password.',
    'login.failed': 'Sign in failed.',
    'login.noAccount': 'No account yet?',
    'login.register': 'Register',

    'register.eyebrow': 'Khmer OCR',
    'register.headline': 'Read Khmer text in documents, fast.',
    'register.intro': 'Create a free account to scan ID cards and passports, and to use the API in your own projects.',
    'register.p1.title': 'Read Khmer ID cards',
    'register.p1.text': 'Scan a Khmer ID card and get the text line by line.',
    'register.p2.title': 'Read passports',
    'register.p2.text': 'Scan a passport page and copy the data you need.',
    'register.p3.title': 'Your own API key',
    'register.p3.text': 'Every account gets an API key to use in your own projects.',
    'register.p4.title': 'Results in seconds',
    'register.p4.text': 'Upload an image and get the text back quickly.',
    'register.p5.title': 'Copy and reuse',
    'register.p5.text': 'Copy the text you read and paste it straight into your own tools.',
    'register.p6.title': 'Works with phone photos',
    'register.p6.text': 'Take a picture of a document with your phone and scan it right away.',
    'register.p7.title': 'Khmer and Latin text',
    'register.p7.text': 'Names and numbers are read in both Khmer and Latin script on the same document.',
    'register.p8.title': 'Check before you use',
    'register.p8.text': 'Review the text and fix anything that is wrong before you copy it.',
    'register.p9.title': 'Free to start',
    'register.p9.text': 'Create a free account and start scanning straight away.',
    'register.p10.title': 'Easy to connect',
    'register.p10.text': 'Send an image to the API and get the result back in a format your code can read.',
    'register.note': 'The first request after a break can take longer while the models load.',
    'register.title': 'Create an account',
    'register.subtitle': 'Fill in the details below to register.',
    'register.name': 'Name',
    'register.email': 'E-mail',
    'register.password': 'Password',
    'register.passwordHint': 'At least 8 characters',
    'register.confirm': 'Confirm password',
    'register.show': 'Show',
    'register.hide': 'Hide',
    'register.mismatch': 'The two passwords do not match.',
    'register.haveAccount': 'Already have an account?',
    'register.signIn': 'Sign in',
    'register.submit': 'Register',
    'register.busy': 'Creating account…',
    'register.errMissing': 'Enter your name, e-mail and password.',
    'register.errEmail': 'Enter a valid e-mail address.',
    'register.errShort': 'The password needs at least 8 characters.',
    'register.errFailed': 'Registration failed.',
    'register.done.title': 'Your account is ready',
    'register.done.text': 'This is your personal API key. Copy it now: it is shown only once and cannot be read again.',
    'register.done.copy': 'Copy key',
    'register.done.copied': 'Copied',
    'register.done.continue': 'Continue',

    'home.status.checking': 'Checking status…',
    'home.status.ok': 'Service is running',
    'home.status.down': 'Service temporarily unavailable',
    'home.title1': 'Read Khmer text from images',
    'home.title2': 'automatically',
    'home.intro': 'An API that reads Khmer ID cards and passports and returns JSON ready to use in your system.',
    'home.login': 'Sign in',
    'home.register': 'Create account',
    'home.howto': 'How it works',
    'home.f1.title': 'ID card',
    'home.f1.text': 'Extracts the card number, name in Khmer and Latin, date of birth, sex and address.',
    'home.f2.title': 'Passport',
    'home.f2.text': 'Reads the passport data page, including the MRZ zone.',
    'home.f3.title': 'Security',
    'home.f3.text': 'An API key or token is required, and every request is logged.',
    'home.start': 'Get started',
    'home.step': 'Step',
    'home.s1': 'Create an account or sign in to get an API key.',
    'home.s2': 'Send the image to the endpoint for your document type.',
    'home.s3': 'Receive the result as JSON and use it in your system.',
    'home.curl': 'curl example',
    'home.copy': 'Copy',
    'home.copied': 'Copied',
    'home.endpoints': 'Endpoints',
    'home.ep.id': 'Read an ID card',
    'home.ep.passport': 'Read a passport',
    'home.ep.health': 'Check service status',
    'home.info': 'Important',
    'home.i1': 'Supported image formats: JPG, PNG and WEBP.',
    'home.i2': 'Maximum image size: 4 MB.',
    'home.i3': 'The first request after idle time may be slower because the model has to load.',
    'home.i4': 'Send your API key in the header',
    'home.or': 'or',
    // en
    'home.nav.features': 'Features',
    'home.menu': 'Menu',

    'settings.title': 'Settings',
    'settings.subtitle': 'Your account and the credentials used to call the API.',
    'settings.account': 'Account',
    'settings.name': 'Name',
    'settings.email': 'Email',
    'settings.role': 'Role',

    'settings.key.title': 'API key',
    'settings.key.hint': 'Use this key in the X-API-Key header. It is shown only once, so create a new one if you lose it.',
    'settings.key.serverManaged': 'This account uses a key from the server settings, so it cannot be replaced here.',
    'settings.key.create': 'Create new key',
    'settings.key.confirmTitle': 'Replace your current API key?',
    'settings.key.confirmText': 'This replaces your current key. Anything still using the old key stops working immediately.',
    'settings.key.replace': 'Replace key',
    'settings.key.creating': 'Creating…',
    'settings.key.cancel': 'Cancel',
    'settings.key.errCreate': 'Could not create a key.',
    'settings.key.errCopy': 'Could not copy the API key.',

    'settings.modal.title': 'API key created',
    'settings.modal.subtitle': 'Your new API key is ready to use.',
    'settings.modal.close': 'Close',
    'settings.modal.warnTitle': 'Save your API key now',
    'settings.modal.warnText': 'This is the only time your full API key will be displayed. Copy it or download the JSON file before closing this window.',
    'settings.modal.yourKey': 'Your API key',
    'settings.modal.copy': 'Copy',
    'settings.modal.copied': 'Copied',
    'settings.modal.copyKey': 'Copy API key',
    'settings.modal.copiedClipboard': 'Copied to clipboard',
    'settings.modal.download': 'Download JSON',
    'settings.modal.done': 'Done',

    'settings.session.title': 'Session token',
    'settings.session.text': 'Valid for this sign-in only. Your permanent API key is shown once when it is created. Use “Create new key” above if you need another.',
    'settings.session.show': 'Show',
    'settings.session.hide': 'Hide',
    'settings.session.copy': 'Copy',
    'settings.session.copied': 'Copied',
    'settings.session.warn': 'Treat this like a password. Anyone with it can act as you.',
    'settings.session.none': 'No active session token.',

    'settings.usage.title': 'API usage',
    'settings.usage.note': 'Replace YOUR_TOKEN with your API key.',
};

export type Key = keyof typeof en;

const km: Record<Key, string> = {
    'app.name': 'សម្គាល់អក្សរខ្មែរ',
    'header.lang': 'ភាសា',

    'login.title': 'ចូលគណនី',
    'login.subtitle': 'សូមបញ្ចូលអ៊ីមែល និងពាក្យសម្ងាត់របស់អ្នក។',
    'login.headline': 'សូមស្វាគមន៍មកវិញ។',
    'login.intro': 'ចូលគណនីដើម្បីបន្តស្កេនអត្តសញ្ញាណប័ណ្ណ និងលិខិតឆ្លងដែនរបស់អ្នក។',
    'login.email': 'អ៊ីមែល',
    'login.password': 'ពាក្យសម្ងាត់',
    'login.show': 'បង្ហាញ',
    'login.hide': 'លាក់',
    'login.remember': 'ចងចាំខ្ញុំនៅលើឧបករណ៍នេះ',
    'login.submit': 'ចូលគណនី',
    'login.busy': 'កំពុងចូល…',
    'login.missing': 'សូមបញ្ចូលអ៊ីមែល និងពាក្យសម្ងាត់។',
    'login.failed': 'ការចូលគណនីបានបរាជ័យ។',
    'login.noAccount': 'មិនទាន់មានគណនីមែនទេ?',
    'login.register': 'ចុះឈ្មោះ',

    'register.eyebrow': 'សម្គាល់អក្សរខ្មែរ',
    'register.headline': 'សម្គាល់អក្សរខ្មែរលើឯកសារបានយ៉ាងរហ័ស។',
    'register.intro': 'បង្កើតគណនីឥតគិតថ្លៃ ដើម្បីស្កេនអត្តសញ្ញាណប័ណ្ណ និងលិខិតឆ្លងដែន ព្រមទាំងប្រើប្រាស់ API ក្នុងគម្រោងផ្ទាល់ខ្លួនរបស់អ្នក។',
    'register.p1.title': 'សម្គាល់អក្សរលើអត្តសញ្ញាណប័ណ្ណ',
    'register.p1.text': 'អានអត្តសញ្ញាណប័ណ្ណខ្មែរ និងទទួលបានអត្ថបទតាមបន្ទាត់នីមួយៗ។',
    'register.p2.title': 'សម្គាល់អក្សរលើលិខិតឆ្លងដែន',
    'register.p2.text': 'ស្កេនទំព័រលិខិតឆ្លងដែន និងចម្លងទិន្នន័យដែលអ្នកត្រូវការ។',
    'register.p3.title': 'សោ API ផ្ទាល់ខ្លួន',
    'register.p3.text': 'គណនីនីមួយៗទទួលបានសោ API សម្រាប់ប្រើប្រាស់ក្នុងគម្រោងផ្ទាល់ខ្លួន។',
    'register.p4.title': 'ទទួលលទ្ធផលក្នុងប៉ុន្មានវិនាទី',
    'register.p4.text': 'ផ្ទុករូបភាពឡើង ហើយទទួលបានអត្ថបទមកវិញយ៉ាងរហ័ស។',
    'register.p5.title': 'ចម្លង និងយកទៅប្រើបន្ត',
    'register.p5.text': 'ចម្លងអត្ថបទដែលបានអាន ហើយបិទភ្ជាប់ទៅក្នុងឧបករណ៍របស់អ្នកភ្លាមៗ។',
    'register.p6.title': 'ប្រើបានជាមួយរូបថតពីទូរសព្ទ',
    'register.p6.text': 'ថតរូបឯកសារដោយទូរសព្ទរបស់អ្នក ហើយស្កេនបានភ្លាមៗ។',
    'register.p7.title': 'អក្សរខ្មែរ និងអក្សរឡាតាំង',
    'register.p7.text': 'ឈ្មោះ និងលេខត្រូវបានអានទាំងជាអក្សរខ្មែរ និងអក្សរឡាតាំងលើឯកសារតែមួយ។',
    'register.p8.title': 'ពិនិត្យមុនពេលប្រើ',
    'register.p8.text': 'ពិនិត្យអត្ថបទ ហើយកែអ្វីដែលមិនត្រឹមត្រូវ មុនពេលចម្លងយកទៅប្រើ។',
    'register.p9.title': 'ចាប់ផ្តើមដោយឥតគិតថ្លៃ',
    'register.p9.text': 'បង្កើតគណនីឥតគិតថ្លៃ ហើយចាប់ផ្តើមស្កេនបានភ្លាមៗ។',
    'register.p10.title': 'ងាយស្រួលភ្ជាប់ទៅកម្មវិធី',
    'register.p10.text': 'ផ្ញើរូបភាពទៅ API ហើយទទួលបានលទ្ធផលជាទម្រង់ដែលកូដរបស់អ្នកអានបាន។',
    'register.note': 'សំណើដំបូងបន្ទាប់ពីមិនបានប្រើប្រាស់មួយរយៈ អាចចំណាយពេលយូរបន្តិច ដោយសារត្រូវផ្ទុកម៉ូដែល។',
    'register.title': 'បង្កើតគណនីថ្មី',
    'register.subtitle': 'សូមបំពេញព័ត៌មានខាងក្រោម ដើម្បីចុះឈ្មោះ។',
    'register.name': 'ឈ្មោះ',
    'register.email': 'អ៊ីមែល',
    'register.password': 'ពាក្យសម្ងាត់',
    'register.passwordHint': 'យ៉ាងតិច ៨ តួអក្សរ',
    'register.confirm': 'បញ្ជាក់ពាក្យសម្ងាត់',
    'register.show': 'បង្ហាញ',
    'register.hide': 'លាក់',
    'register.mismatch': 'ពាក្យសម្ងាត់ទាំងពីរមិនត្រូវគ្នាទេ។',
    'register.haveAccount': 'មានគណនីរួចហើយមែនទេ?',
    'register.signIn': 'ចូលគណនី',
    'register.submit': 'ចុះឈ្មោះ',
    'register.busy': 'កំពុងបង្កើតគណនី…',
    'register.errMissing': 'សូមបំពេញឈ្មោះ អ៊ីមែល និងពាក្យសម្ងាត់។',
    'register.errEmail': 'សូមបញ្ចូលអាសយដ្ឋានអ៊ីមែលដែលត្រឹមត្រូវ។',
    'register.errShort': 'ពាក្យសម្ងាត់ត្រូវមានយ៉ាងតិច ៨ តួអក្សរ។',
    'register.errFailed': 'ការចុះឈ្មោះបានបរាជ័យ។',
    'register.done.title': 'គណនីរបស់អ្នករួចរាល់ហើយ',
    'register.done.text': 'នេះជាសោ API ផ្ទាល់ខ្លួនរបស់អ្នក។ សូមចម្លងឥឡូវនេះ ព្រោះវាបង្ហាញតែម្តងគត់ ហើយមិនអាចមើលឃើញម្តងទៀតបានទេ។',
    'register.done.copy': 'ចម្លងសោ',
    'register.done.copied': 'បានចម្លង',
    'register.done.continue': 'បន្ត',

    'home.status.checking': 'កំពុងពិនិត្យស្ថានភាព…',
    'home.status.ok': 'សេវាកំពុងដំណើរការ',
    'home.status.down': 'សេវាមិនអាចប្រើបានបណ្តោះអាសន្ន',
    'home.title1': 'អានអក្សរខ្មែរពីរូបភាព',
    'home.title2': 'ដោយស្វ័យប្រវត្តិ',
    'home.intro': 'API សម្រាប់អានអត្តសញ្ញាណប័ណ្ណ និងលិខិតឆ្លងដែនខ្មែរ ហើយត្រឡប់លទ្ធផលជា JSON ដែលរួចរាល់សម្រាប់យកទៅប្រើក្នុងប្រព័ន្ធរបស់អ្នក។',
    'home.login': 'ចូលប្រើប្រាស់ប្រព័ន្ធ',
    'home.register': 'បង្កើតគណនី',
    'home.howto': 'ជំហានប្រើប្រាស់',
    'home.f1.title': 'អត្តសញ្ញាណប័ណ្ណ',
    'home.f1.text': 'ទាញយកលេខប័ណ្ណ ឈ្មោះជាអក្សរខ្មែរ និងឡាតាំង ថ្ងៃកំណើត ភេទ និងអាសយដ្ឋាន។',
    'home.f2.title': 'លិខិតឆ្លងដែន',
    'home.f2.text': 'អានព័ត៌មានលើទំព័រលិខិតឆ្លងដែន រួមទាំងតំបន់ MRZ ផងដែរ។',
    'home.f3.title': 'សុវត្ថិភាព',
    'home.f3.text': 'ត្រូវការ API key ឬ token ដើម្បីប្រើប្រាស់ ហើយរាល់សំណើត្រូវបានកត់ត្រាទុក។',
    'home.start': 'ចាប់ផ្តើមប្រើ',
    'home.step': 'ជំហាន',
    'home.s1': 'បង្កើតគណនី ឬចូលប្រើ ដើម្បីទទួលបាន API key។',
    'home.s2': 'ផ្ញើរូបភាពទៅ endpoint ដែលត្រូវនឹងប្រភេទឯកសារ។',
    'home.s3': 'ទទួលលទ្ធផលជា JSON ហើយយកទៅប្រើបន្តទៀត។',
    'home.curl': 'ឧទាហរណ៍ curl',
    'home.copy': 'ចម្លង',
    'home.copied': 'បានចម្លង',
    'home.endpoints': 'Endpoints',
    'home.ep.id': 'អានអត្តសញ្ញាណប័ណ្ណ',
    'home.ep.passport': 'អានលិខិតឆ្លងដែន',
    'home.ep.health': 'ពិនិត្យស្ថានភាពសេវា',
    'home.info': 'ព័ត៌មានសំខាន់',
    'home.i1': 'ទ្រង់ទ្រាយរូបភាពដែលគាំទ្រ៖ JPG, PNG និង WEBP។',
    'home.i2': 'ទំហំរូបភាពអតិបរមា ៤ MB។',
    'home.i3': 'សំណើដំបូងក្រោយពេលទំនេរអាចយឺតជាងធម្មតា ព្រោះត្រូវផ្ទុកម៉ូដែលជាមុន។',
    'home.i4': 'ផ្ញើ API key តាម header',
    'home.or': 'ឬ',

    // km
    'home.nav.features': 'លក្ខណៈពិសេស',
    'home.menu': 'ម៉ឺនុយ',

     'settings.title': 'ការកំណត់',
    'settings.subtitle': 'គណនីរបស់អ្នក និងអត្តសញ្ញាណប័ណ្ណដែលប្រើសម្រាប់ហៅ API។',
    'settings.account': 'គណនី',
    'settings.name': 'ឈ្មោះ',
    'settings.email': 'អ៊ីមែល',
    'settings.role': 'តួនាទី',

    'settings.key.title': 'សោ API',
    'settings.key.hint': 'ប្រើសោនេះក្នុង header X-API-Key។ វាត្រូវបានបង្ហាញតែម្តងគត់ ដូច្នេះសូមបង្កើតសោថ្មី ប្រសិនបើអ្នកបាត់វា។',
    'settings.key.serverManaged': 'គណនីនេះប្រើសោពីការកំណត់ម៉ាស៊ីនមេ ដូច្នេះមិនអាចជំនួសនៅទីនេះបានទេ។',
    'settings.key.create': 'បង្កើតសោថ្មី',
    'settings.key.confirmTitle': 'ជំនួសសោ API បច្ចុប្បន្នរបស់អ្នកមែនទេ?',
    'settings.key.confirmText': 'សកម្មភាពនេះនឹងជំនួសសោបច្ចុប្បន្នរបស់អ្នក។ អ្វីៗដែលនៅតែប្រើសោចាស់ នឹងឈប់ដំណើរការភ្លាមៗ។',
    'settings.key.replace': 'ជំនួសសោ',
    'settings.key.creating': 'កំពុងបង្កើត…',
    'settings.key.cancel': 'បោះបង់',
    'settings.key.errCreate': 'មិនអាចបង្កើតសោបានទេ។',
    'settings.key.errCopy': 'មិនអាចចម្លងសោ API បានទេ។',

    'settings.modal.title': 'បានបង្កើតសោ API',
    'settings.modal.subtitle': 'សោ API ថ្មីរបស់អ្នករួចរាល់សម្រាប់ប្រើប្រាស់។',
    'settings.modal.close': 'បិទ',
    'settings.modal.warnTitle': 'សូមរក្សាទុកសោ API របស់អ្នកឥឡូវនេះ',
    'settings.modal.warnText': 'នេះជាលើកតែមួយគត់ដែលសោ API ពេញលេញរបស់អ្នកត្រូវបានបង្ហាញ។ សូមចម្លងវា ឬទាញយកឯកសារ JSON មុនពេលបិទបង្អួចនេះ។',
    'settings.modal.yourKey': 'សោ API របស់អ្នក',
    'settings.modal.copy': 'ចម្លង',
    'settings.modal.copied': 'បានចម្លង',
    'settings.modal.copyKey': 'ចម្លងសោ API',
    'settings.modal.copiedClipboard': 'បានចម្លងទៅក្ដារតម្បៀតខ្ទាស់',
    'settings.modal.download': 'ទាញយក JSON',
    'settings.modal.done': 'រួចរាល់',

    'settings.session.title': 'ថូខឹនសម័យ',
    'settings.session.text': 'មានសុពលភាពសម្រាប់តែការចូលគណនីនេះប៉ុណ្ណោះ។ សោ API អចិន្ត្រៃយ៍របស់អ្នកត្រូវបានបង្ហាញតែម្តងនៅពេលបង្កើត។ សូមប្រើ “បង្កើតសោថ្មី” ខាងលើ ប្រសិនបើអ្នកត្រូវការសោមួយទៀត។',
    'settings.session.show': 'បង្ហាញ',
    'settings.session.hide': 'លាក់',
    'settings.session.copy': 'ចម្លង',
    'settings.session.copied': 'បានចម្លង',
    'settings.session.warn': 'សូមចាត់ទុកវាដូចពាក្យសម្ងាត់។ អ្នកដែលមានវា អាចធ្វើសកម្មភាពជាអ្នកបាន។',
    'settings.session.none': 'គ្មានថូខឹនសម័យដែលកំពុងសកម្មទេ។',

    'settings.usage.title': 'ការប្រើប្រាស់ API',
    'settings.usage.note': 'ជំនួស YOUR_TOKEN ដោយសោ API របស់អ្នក។',

};

const dict: Record<Lang, Record<Key, string>> = { en, km };

// ---- the chosen language: remembered in the browser, shared by every component ----
const KEY = 'ocr_lang';

function initial(): Lang {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === 'km' || saved === 'en') return saved;
  } catch { /* storage blocked */ }
  // first visit: English browsers get English, everyone else Khmer
  return typeof navigator !== 'undefined' && navigator.language?.toLowerCase().startsWith('en') ? 'en' : 'km';
}

let current: Lang = initial();
const listeners = new Set<() => void>();
if (typeof document !== 'undefined') document.documentElement.lang = current;

export function setLang(next: Lang) {
    current = next;
    try { localStorage.setItem(KEY, next); } catch { /* ignore */ }
    if (typeof document !== 'undefined') document.documentElement.lang = next;
    listeners.forEach((fn) => fn());
}

const subscribe = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
const snapshot = () => current;

export function useLang(): [Lang, (l: Lang) => void] {
    return [useSyncExternalStore(subscribe, snapshot, snapshot), setLang];
}

/** const t = useT();  t('login.title') */
export function useT() {
    const [lang] = useLang();
    return (key: Key) => dict[lang][key];
}