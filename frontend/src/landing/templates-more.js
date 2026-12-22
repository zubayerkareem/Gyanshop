import { newSection as s } from './registry'

// Layouts for templates 2–7. Copy is sample text and images are left empty, so
// every page is filled with the store's own material.
const settings = extra => ({
  primary: '#e46e8b', dotted: false, stickyCta: true, stickyLabel: 'অর্ডার করুন', whatsapp: true,
  footerText: '', thankYouTitle: '', thankYouText: '', ...extra,
})
const pts = (...list) => list.map(text => ({ text }))
const card = (icon, title, text = '') => ({ icon, title, text })
const light = { bg: '#ffffff', textColor: '#171717' }
const codNote = { paymentTitle: 'ক্যাশ অন ডেলিভারি', paymentText: 'পণ্য হাতে পেয়ে দেখে টাকা দিন। নিশ্চিত হলে তবেই অর্ডার করুন।' }

const clock = {
  key: 'clock', name: 'প্রিমিয়াম ডেকোর', color: '#4a2410', description: 'পাশাপাশি হিরো · ফিচার কার্ড · ভিডিও · রিভিউ · কল/মেসেজ বাটন',
  build: () => ({
    settings: settings({ primary: '#d9773c', button: '#c75f22' }),
    sections: [
      s('splitHero', { badge: 'কালার গ্যারান্টি · মেশিন ওয়ারেন্টি · ফ্রি ব্যাটারি', headline: 'সময় দেখুন, সাথে ঘরের সৌন্দর্যও', highlight: 'বাড়িয়ে ফেলুন', text: 'প্রিমিয়াম ডিজাইন, টেকসই এবং সাশ্রয়ী দামে।', buttonLabel: 'অর্ডার করুন', imageSide: 'right' }),
      s('cards', { title: 'কেন এটি নেবেন?', items: [card('shield', 'কালার গ্যারান্টি', 'রং থাকবে নতুনের মতো'), card('refresh', 'মেশিন ওয়ারেন্টি', 'নিশ্চিন্তে ব্যবহার করুন'), card('star', 'প্রিমিয়াম ডিজাইন', 'যেকোনো ঘরে মানানসই'), card('gift', 'ফ্রি ব্যাটারি', 'সাথে প্লাগ ও স্ক্রু')] }, { bg: '#f7f8fa' }),
      s('reviews', { title: 'ক্রেতাদের মতামত' }),
      s('video', { title: 'প্রোডাক্টটি দেখে নিন', buttonLabel: 'অর্ডার করুন' }),
      s('steps', { title: 'যা যা পাচ্ছেন', items: [{ title: 'সঠিক সময়', text: 'মানসম্মত মেশিন' }, { title: 'দীর্ঘস্থায়ী রং' }, { title: 'সহজে দেয়ালে লাগানো যায়' }] }),
      s('gallery', { title: 'আরও ছবি' }),
      s('contact', { title: 'অর্ডার করতে যোগাযোগ করুন' }, { bg: '#f7f8fa' }),
      s('checkout', codNote),
    ],
  }),
}

const iqra = {
  key: 'kidsbook', name: 'কিডস বুক (রঙিন)', color: '#ea436b', description: 'টপ বার · রঙিন হেডলাইন · বেনিফিট · অফার প্রাইস',
  build: () => ({
    settings: settings({ primary: '#ea436b', button: '#fdbe2f', buttonText: '#ffffff', barColor: '#fdbe2f', barText: '#171717', bg: '#faf8f6' }),
    sections: [
      s('announce', { text: 'ইন্টেলিজেন্স বুক | রেকর্ডিং ফিচার | ১ বছরের ওয়ারেন্টি' }, { padding: 0, full: true }),
      s('headline', { banner: 'শিশুর মেধা ও সৃজনশীলতা বিকাশে সাহায্য করবে', parts: [{ text: 'খেলতে খেলতে শিখবে', color: '#139ac6' }, { text: 'বাংলা ইংরেজি আরবি সংখ্যা', color: '#ea436b' }, { text: 'শব্দসহ সবকিছু', color: '#46b01a' }, { text: 'আপনার সোনামণি', color: '#3c3a7c' }] }),
      s('image', { buttonLabel: 'অর্ডার করুন' }, { padding: 12 }),
      s('image', { caption: 'মোবাইল আসক্তি কমাতে সাহায্য করে — স্টক সীমিত', buttonLabel: 'অর্ডার করুন' }),
      s('benefits', { title: 'বাচ্চা যা যা শিখবে', items: pts('বাংলা বর্ণমালা', 'ইংরেজি অক্ষর ও শব্দ', 'আরবি হরফ', 'সংখ্যা ও গণনা', 'ছড়া ও গল্প'), buttonLabel: 'অর্ডার করুন' }),
      s('price', { title: 'বিশেষ অফার', newLabel: 'অফার মূল্য:', newPrice: '১,০৯৯ টাকা', note: 'ডেলিভারি চার্জ প্রযোজ্য' }),
      s('benefits', { title: 'কীভাবে মেধা বিকাশে সাহায্য করে', items: pts('মনোযোগ বাড়ায়', 'স্মৃতিশক্তি উন্নত করে', 'নিজে নিজে শেখার অভ্যাস', 'স্ক্রিন থেকে দূরে রাখে') }),
      s('image'),
      s('checkout', { ...codNote, addressLabel: 'জেলা, থানা, এলাকা *', phoneLabel: 'মোবাইল নম্বর *' }, light),
    ],
  }),
}

const talking = {
  key: 'talkingbook', name: 'টকিং বুক (ক্রিম)', color: '#f0612e', description: 'প্রাইস ব্লক · ফিচার কার্ড · টেস্টিমোনিয়াল · ট্রাস্ট কার্ড',
  build: () => ({
    settings: settings({ primary: '#f0612e', headingColor: '#1f2937', bg: '#fffde7' }),
    sections: [
      s('headline', { parts: [{ text: 'পড়া হবে এখন' }, { text: 'আনন্দের খেলা', color: '#f0612e' }], subtitle: 'রিচার্জেবল ইন্টেলিজেন্স টকিং বুক' }),
      s('image', {}, { padding: 8 }),
      s('price', { oldLabel: 'রেগুলার:', oldPrice: '২,৫০০৳', newLabel: 'অফার:', newPrice: '১,০৯০৳', note: 'ফ্রি ডেলিভারি · ক্যাশ অন ডেলিভারি', buttonLabel: 'অর্ডার করুন' }),
      s('text', { html: '<h2>বাচ্চা কি সারাদিন মোবাইলে?</h2><p>জোর করে কেড়ে নিলে কান্না, দিয়ে দিলে চিন্তা।</p><p>বিকল্প হিসেবে এমন কিছু দিন, যা দিয়ে খেলতে খেলতে শেখা যায়।</p>' }),
      s('cards', { title: 'বইটিতে যা আছে', items: [card('star', 'বর্ণমালা'), card('support', 'দুই ধরনের কণ্ঠ'), card('check', 'অঙ্ক শেখা'), card('gift', 'ছড়া ও গল্প'), card('refresh', 'রিচার্জেবল ব্যাটারি')] }),
      s('image', {}, { padding: 8 }),
      s('benefits', { title: 'কেন এই বই', items: pts('খেলার ছলে শেখা', 'উচ্চারণ শুনে শেখা', 'সহজে বহনযোগ্য', 'উপহার হিসেবে দারুণ'), buttonLabel: 'অর্ডার করুন' }),
      s('price', { title: 'সীমিত সময়ের অফার', newPrice: '১,০৯০৳', note: 'ফ্রি ডেলিভারি', buttonLabel: 'এখনই অর্ডার করুন' }, { tint: true }),
      s('features', { items: [card('shield', 'অরিজিনাল পণ্য'), card('truck', 'ফ্রি ডেলিভারি'), card('cash', 'ক্যাশ অন ডেলিভারি'), card('support', 'কাস্টমার সাপোর্ট')] }),
      s('checkout', codNote),
    ],
  }),
}

const bornomala = {
  key: 'darkbook', name: 'ডার্ক অফার পেজ', color: '#020a33', description: 'গাঢ় নীল ব্যাকগ্রাউন্ড · লাল হেডিং · প্রাইস · রিভিউ',
  build: () => ({
    settings: settings({ primary: '#d40d12', button: '#f58a07', bg: '#020a33', textColor: '#ffffff', headingPill: true, priceColor: '#ffd21f' }),
    sections: [
      s('headline', { parts: [{ text: 'বিশেষ ডিসকাউন্ট — বাচ্চারা বই পড়বে খেলার ছলে' }], banner: 'ডেলিভারি চার্জ একদম ফ্রি', subtitle: '৬ মাসের ওয়ারেন্টি' }, { maxWidth: 640 }),
      s('image', { caption: '১ চার্জে ২-৩ দিন চলবে', buttonLabel: 'অর্ডার করতে ক্লিক করুন' }, { padding: 8 }),
      s('benefits', { title: 'আমাদের থেকে কেন নেবেন', items: pts('অভিজ্ঞতার সাথে বাছাই করা পণ্য', 'অগ্রিম টাকা দিতে হবে না', 'হাতে নিয়ে দেখে টাকা দিবেন') }, { maxWidth: 640, textColor: '#171717' }),
      s('price', { oldLabel: 'রেগুলার মূল্য:', oldPrice: '১৫৯০ টাকা', newLabel: 'অফার মূল্য:', newPrice: '১০৫০ টাকা', buttonLabel: 'অর্ডার করতে ক্লিক করুন' }),
      s('reviews', { title: 'কাস্টমারদের রিভিউ' }, { maxWidth: 720 }),
      s('checkout', { ...codNote, productsTitle: 'অর্ডার করতে নাম, ফোন নম্বর ও ঠিকানা দিন' }, light),
    ],
  }),
}

const artset = {
  key: 'artset', name: 'আর্ট সেট অফার', color: '#e11d2e', description: 'অফার হিরো · ছবিসহ কার্ড · রিভিউ · সতর্কতা · স্টিকি প্রাইস বার',
  build: () => ({
    settings: settings({ primary: '#e11d2e', bg: '#faf7f2', headingColor: '#171717', stickyLabel: 'এখনই অর্ডার করুন', stickyOldPrice: '১,৩৫০৳', stickyPrice: '৮৯৯৳' }),
    sections: [
      s('announce', { text: 'বিশেষ অফার চলছে — সারাদেশে হোম ডেলিভারি' }, { padding: 0, full: true }),
      s('headline', { banner: 'বেস্ট সেলার', parts: [{ text: '২০৮ পিসের মেগা আর্ট সেট' }], subtitle: 'এক বক্সেই আঁকার সব সরঞ্জাম' }),
      s('price', { oldLabel: 'আগের দাম', oldPrice: '১,৩৫০৳', newLabel: 'অফার দাম', newPrice: '৮৯৯৳', buttonLabel: 'অর্ডার করুন' }, { padding: 8 }),
      s('image'),
      s('benefits', { items: pts('স্ক্রিন টাইম কমায়', 'জেদ কমাতে সাহায্য করে', 'সৃজনশীলতা বাড়ায়', 'ক্যাশ অন ডেলিভারি') }),
      s('cards', { title: 'কেন কিনবেন', items: [card('gift', 'এক বক্সেই সব'), card('star', 'আর্ট বোর্ড'), card('refresh', 'ভাঁজ করা যায়'), card('truck', 'সহজে বহনযোগ্য'), card('check', 'গোছানো সাজানো'), card('shield', 'ত্বকের জন্য নিরাপদ')], buttonLabel: 'অর্ডার করুন' }),
      s('reviews', { title: 'ক্রেতাদের রিভিউ' }),
      s('text', { html: '<h2>সতর্কতা</h2><p>কম দামে ছোট বক্স কিনে ঠকবেন না। অর্ডারের আগে পিস সংখ্যা ও সাইজ মিলিয়ে নিন।</p>' }, { bg: '#fff1f2' }),
      s('gallery', { buttonLabel: 'অর্ডার করুন' }),
      s('checkout', codNote, light),
    ],
  }),
}

const shelf = {
  key: 'shelf', name: 'হোম শেলফ (গোল্ড)', color: '#f5b800', description: 'পাশাপাশি হিরো · ৬ ফিচার কার্ড · কালার কার্ড · অর্ডার ধাপ · FAQ',
  build: () => ({
    settings: settings({ primary: '#e5a800', button: '#f5b800', buttonText: '#171717', bg: '#fbf8f1', dotted: true, headingColor: '#171717' }),
    sections: [
      s('splitHero', { imageSide: 'left', badge: 'ইসলামিক ওয়াল শেলফ', headline: 'কুরআন, জায়নামাজ, টুপি, আতর সব থাকবে', highlight: 'এক শেলফে', text: 'দেয়ালে লাগানো মজবুত স্টিলের শেলফ।', bullets: pts('প্রতিটি জিনিসের আলাদা জায়গা', 'মজবুত স্টিল, জং প্রতিরোধী পেইন্ট'), price: '১,৯৫০৳', priceNote: 'থেকে শুরু · কালার ভেদে দাম ভিন্ন', buttonLabel: 'অর্ডার করতে চাই' }),
      s('cards', { title: 'এক শেলফে ৬ সুবিধা', items: [card('star', 'কুরআন রাখার জায়গা'), card('check', 'জায়নামাজ রেল'), card('check', '৪টি হুক'), card('check', 'প্রয়োজনীয় জিনিসের তাক'), card('check', 'আতরের তাক'), card('gift', 'ফ্রি ফ্রেম ছবি')] }),
      s('image', { caption: 'স্টিল বডি · জং-প্রতিরোধী পেইন্ট · ৩টি কালার' }),
      s('cards', { title: 'পছন্দের কালার বেছে নিন', items: [card('', 'ব্ল্যাক', '১,৯৫০৳'), card('', 'হোয়াইট', '১,৯৫০৳'), card('', 'গোল্ড', '২,৪৫০৳')], buttonLabel: 'অর্ডার করুন' }),
      s('reviews', { title: 'ক্রেতাদের রিভিউ' }),
      s('steps', { title: 'যেভাবে অর্ডার করবেন', items: [{ title: 'কালার ও পরিমাণ বেছে নিন' }, { title: 'নাম, ঠিকানা ও ফোন দিন' }, { title: 'পণ্য হাতে পেয়ে টাকা দিন' }], buttonLabel: 'অর্ডার করুন' }),
      s('faq', { title: 'সাধারণ প্রশ্ন', items: [{ question: 'পেমেন্ট কীভাবে করব?', answer: 'পণ্য হাতে পেয়ে ক্যাশ অন ডেলিভারি।' }, { question: 'ডেলিভারি চার্জ কত?', answer: 'এলাকা অনুযায়ী অর্ডার ফর্মে দেখানো হবে।' }, { question: 'জং ধরবে?', answer: 'জং-প্রতিরোধী পেইন্ট করা।' }] }),
      s('contact', { title: 'কোনো প্রশ্ন থাকলে' }),
      s('checkout', { ...codNote, productsTitle: 'কালার ও পরিমাণ বেছে নিন' }, light),
    ],
  }),
}

const tasbeeh = {
  key: 'tasbeehring', name: 'স্মার্ট তাসবীহ রিং (ইমারেল্ড)', color: '#d97706', description: 'অরিজিনাল ডিজাইন কপি · হিরো · ৬ পয়েন্ট · অর্ডার ফর্ম',
  build: () => ({
    settings: settings({ primary: '#059669', button: '#d97706', buttonText: '#ffffff', dotted: false, whatsapp: false, stickyLabel: 'অর্ডার করুন', bg: '#ffffff', headingColor: '#065f46', textColor: '#1e293b' }),
    sections: [
      s('customHtml', { html: "<section class=\"hero-section\"><div class=\"content-container hero-flex\"><div class=\"hero-info\"><h1 class=\"headline-xl\">\"ব্যস্ততার ভিড়েও <span class=\"highlight-gold\">ঈমানের স্পন্দন</span> কি হারিয়ে যাচ্ছে আপনার জীবন থেকে?\"</h1><p class=\"body-text\">আমাদের এই <span class=\"highlight-emerald\">Smart Tasbeeh Ring</span> আপনার হাতকে ব্যস্ত রাখবে সুবহানাল্লাহর মিষ্টতায়, আর হৃদয়কে ভরিয়ে দেবে চিরন্তন আত্মিক প্রশান্তিতে!</p></div><div class=\"hero-visual\"><img src=\"/landing-templates/tasbeeh-ring-1.webp\" alt=\"Smart Tasbeeh Ring\" class=\"hero-image\"/></div><div class=\"hero-cta-block\"><div class=\"cta-container\"><a href=\"#lp-checkout\" class=\"cta-button\">এখনি অর্ডার করুন</a></div></div></div></section><!-- Emotional Hook Points Section --><section class=\"section-padding section-bg-emerald\"><div class=\"content-container\"><div class=\"text-center\"><h2 class=\"headline-lg\">কেন এই Smart Tasbeeh Ring প্রতিটি মুমিনের আত্মিক জীবনের অবিচ্ছেদ্য সঙ্গী?</h2><p class=\"body-text\">পার্থিব কোলাহলের মাঝে প্রতিদিনের প্রতিটি মুহূর্তকে আখিরাতের পাথেয় বানানোর এক আকুল প্রয়াস।</p></div><div id=\"i3817\" class=\"special-flex\"><div class=\"special-info\"><div class=\"hook-list\"><div class=\"hook-item\"><span class=\"hook-item-icon\">🤍</span><span><b>হৃদয়ের চিরন্তন প্রশান্তি:</b> দুনিয়ার হাজারো দুশ্চিন্তা ও মানসিক অস্থিরতার মাঝে জিকিরে ভিজিয়ে রাখুন নিজেকে—স্মরণ করুন মহান আল্লাহকে, যিনি হৃদয়ে এনে দেন আসল শান্তি।</span></div><div class=\"hook-item\"><span class=\"hook-item-icon\">⏳</span><span><b>অলস সময়কে নেকিতে রূপান্তর:</b> জ্যামে আটকে থাকা কিংবা চলার পথের নিঃসঙ্গ অবহেলাকে বানিয়ে নিন জান্নাতের অবিরাম পাথেয়।</span></div><div class=\"hook-item\"><span class=\"hook-item-icon\">🤝</span><span><b>ইবাদতে অবিচল ধারাবাহিকতা:</b> ব্যস্ততার মাঝেও আঙুলের ছোঁয়ায় জিকিরের কথা মনে করিয়ে দিয়ে আপনাকে রাখবে ঈমানি আমলে অবিচল।</span></div><div class=\"hook-item\"><span class=\"hook-item-icon\">🕌</span><span><b>ওজুর সময় নিশ্চিন্ত ছোঁয়া:</b> ওজু কিংবা ইবাদতের পবিত্র মুহূর্তে কোনো বাধা ছাড়াই রিংটি থাকুক আপনার সাথে সব সময়।</span></div><div class=\"hook-item\"><span class=\"hook-item-icon\">🌙</span><span><b>একাকী রাতের গোপন মুনাজাত:</b> তাহাজ্জুদ কিংবা নির্জন রাতের অন্ধকারে নিরবে প্রভুর দরবারে জিকির পৌঁছে দেওয়ার এক একান্ত সাথী।</span></div><div class=\"hook-item\"><span class=\"hook-item-icon\">🎁</span><span><b>আখিরাতের শ্রেষ্ঠ সাদকা ও হাদিয়া:</b> বাবা-মা কিংবা প্রিয়জনকে এমন কিছু উপহার দিন, যার প্রতিটি জিকিরে তাদের সাথে সাথে আপনার আমলনামাতেও জমা হবে অবিরাম সওয়াব।</span></div></div><div class=\"cta-container hero-cta\"><a href=\"#lp-checkout\" class=\"cta-button\">আজই অর্ডার করুন</a></div></div><div class=\"special-visual text-center\"><div class=\"blink-container\"><img src=\"/landing-templates/tasbeeh-ring-2.webp\" alt=\"Smart Tasbeeh Ring Perspective 1\" class=\"blink-img\"/></div></div></div></div></section>", css: ".page-wrapper *{box-sizing:inherit;}.content-container{max-width:1100px;margin-top:0px;margin-right:auto;margin-bottom:0px;margin-left:auto;padding-top:0px;padding-right:15px;padding-bottom:0px;padding-left:15px;}.section-padding{padding-top:30px;padding-right:0px;padding-bottom:30px;padding-left:0px;}.text-center{text-align:center;}.section-bg-emerald{background-color:rgb(240, 253, 244);}.headline-xl{font-size:28px;font-weight:700;line-height:1.35;margin-bottom:8px;color:rgb(6, 95, 70);}.headline-lg{font-size:26px;font-weight:700;margin-bottom:10px;color:rgb(4, 120, 87);}.body-text{font-size:18px;color:rgb(71, 85, 105);margin-bottom:8px;}.highlight-gold{color:rgb(217, 119, 6);font-weight:800;}.highlight-emerald{color:rgb(5, 150, 105);font-weight:800;}.cta-container{margin-top:20px;text-align:center;}.cta-button{display:inline-block;background-color:rgb(217, 119, 6);color:rgb(255, 255, 255);padding-top:14px;padding-right:42px;padding-bottom:14px;padding-left:42px;font-size:19px;font-weight:700;text-decoration-line:none;text-decoration-thickness:initial;text-decoration-style:initial;text-decoration-color:initial;border-top-left-radius:50px;border-top-right-radius:50px;border-bottom-right-radius:50px;border-bottom-left-radius:50px;box-shadow:rgba(217, 119, 6, 0.3) 0px 10px 20px;transition-behavior:normal, normal;transition-duration:0.3s, 0.3s;transition-timing-function:ease, ease;transition-delay:0s, 0s;transition-property:transform, box-shadow;text-transform:uppercase;letter-spacing:0.5px;}.cta-button:hover{transform:translateY(-3px);box-shadow:rgba(217, 119, 6, 0.4) 0px 15px 30px;}.hero-section{padding-top:25px;padding-right:0px;padding-bottom:25px;padding-left:0px;background-image:linear-gradient(135deg, rgb(255, 255, 255) 0%, rgb(236, 253, 245) 100%);background-position-x:initial;background-position-y:initial;background-size:initial;background-repeat:initial;background-attachment:initial;background-origin:initial;background-clip:initial;background-color:initial;}.hero-flex{display:flex;flex-direction:column;row-gap:15px;column-gap:15px;align-items:center;}.hero-info{text-align:center;}.hero-visual{width:100%;}.hero-image{width:100%;height:auto;border-top-left-radius:20px;border-top-right-radius:20px;border-bottom-right-radius:20px;border-bottom-left-radius:20px;box-shadow:rgba(6, 95, 70, 0.12) 0px 20px 40px;object-fit:cover;display:block;margin-bottom:8px;}.hero-cta-block{order:3;text-align:center;}.special-flex{display:grid;grid-template-columns:1fr;row-gap:25px;column-gap:25px;align-items:center;}.blink-container{position:relative;width:100%;max-width:500px;margin-top:0px;margin-right:auto;margin-bottom:0px;margin-left:auto;aspect-ratio:1 / 1;overflow-x:hidden;overflow-y:hidden;border-top-left-radius:20px;border-top-right-radius:20px;border-bottom-right-radius:20px;border-bottom-left-radius:20px;box-shadow:rgba(6, 95, 70, 0.08) 0px 10px 25px;}.blink-img{position: absolute; pointer-events: none;;top:0px;left:0px;width:100%;height:100%;object-fit:cover;transition-behavior:normal;transition-duration:0.5s;transition-timing-function:ease-in-out;transition-delay:0s;transition-property:opacity;}.hook-list{margin-top:10px;margin-right:0px;margin-bottom:10px;margin-left:0px;text-align:left;}.hook-item{display:flex;align-items:flex-start;row-gap:14px;column-gap:14px;padding-top:16px;padding-right:0px;padding-bottom:16px;padding-left:0px;font-size:19px;font-weight:500;color:rgb(30, 41, 59);border-bottom-width:1px;border-bottom-style:solid;border-bottom-color:rgba(6, 95, 70, 0.1);}.hook-item-icon{font-size:24px;flex-shrink:0;line-height:1.2;}#i3817{margin-top:25px;}@keyframes blink-swap{0%, 45%{opacity:0;}55%, 100%{opacity:1;}}@media (min-width: 992px){.hero-flex{display:grid;grid-template-columns:1.2fr 0.8fr;row-gap:30px;column-gap:30px;}.hero-info{text-align:left;order:1;}.hero-visual{order:2;grid-row-start:1;grid-row-end:3;}.hero-cta-block{order:3;text-align:left;}.headline-xl{font-size:46px;}.special-flex{grid-template-columns:1.1fr 0.9fr;row-gap:40px;column-gap:40px;}.section-padding{padding-top:45px;padding-right:0px;padding-bottom:45px;padding-left:0px;}}@media (max-width: 991px){.section-padding{padding-top:20px;padding-right:0px;padding-bottom:20px;padding-left:0px;}.special-visual{margin-top:15px;}}" }, { padding: 0, full: true }),
      s('checkout', { ...codNote, layout: 'list', accent: '#f97316', productsTitle: 'Select Products or Combos', formTitle: 'বিলিং ডিটেইল', buttonLabel: 'অর্ডার টি কনফার্ম করুন' }, { bg: '#fff6ef', padding: 0, full: true, textColor: '#111827' }),
    ],
  }),
}

export const MORE_TEMPLATES = [clock, iqra, talking, bornomala, artset, shelf, tasbeeh]
