import * as S from './sections'
import * as X from './sections-extra'

// Everything the builder needs to know about a section type. `fields` drives
// the editing form; `defaultProps` is used when a section is added.
const text = (key, label) => ({ key, label, type: 'text' })
const area = (key, label) => ({ key, label, type: 'textarea' })
const toggle = (key, label) => ({ key, label, type: 'toggle' })
const images = (key, label) => ({ key, label, type: 'images' })
const list = (key, label, itemFields) => ({ key, label, type: 'list', itemFields })
const heading = text('title', 'শিরোনাম')
const button = text('buttonLabel', 'বাটন লেখা (খালি রাখলে বাটন থাকবে না)')
const icon = { key: 'icon', label: 'আইকন', type: 'select', options: Object.keys(S.ICONS) }

const image = (key, label) => ({ key, label, type: 'image' })
const contact = [text('phone', 'ফোন নম্বর'), text('whatsapp', 'WhatsApp নম্বর (8801...)'), text('messenger', 'Messenger পেজ ইউজারনেম')]

export const SECTION_TYPES = {
  announce: { label: 'টপ বার', Component: X.AnnounceBar, fields: [text('text', 'লেখা')], defaultProps: { text: 'বিশেষ অফার চলছে' } },
  headline: {
    label: 'হেডলাইন', Component: X.Headline,
    fields: [image('logo', 'লোগো'), text('banner', 'ব্যানার লেখা'), list('parts', 'হেডলাইনের অংশ (প্রতিটির আলাদা রং)', [text('text', 'লেখা'), { key: 'color', label: 'রং', type: 'color' }]), area('subtitle', 'সাব-টাইটেল'), button],
    defaultProps: { parts: [{ text: 'আপনার হেডলাইন' }] },
  },
  splitHero: {
    label: 'হিরো (পাশাপাশি)', Component: X.SplitHero,
    fields: [image('image', 'ছবি'), { key: 'imageSide', label: 'ছবি কোন পাশে', type: 'select', options: ['right', 'left'] }, text('badge', 'ব্যাজ'), area('headline', 'হেডলাইন'), text('highlight', 'হাইলাইট অংশ'), area('text', 'বিবরণ'),
      list('bullets', 'পয়েন্ট', [text('text', 'পয়েন্ট')]), text('price', 'দাম'), text('oldPrice', 'আগের দাম'), text('priceNote', 'দামের নোট'), button, ...contact],
    defaultProps: { headline: 'আপনার হেডলাইন', buttonLabel: 'অর্ডার করুন', imageSide: 'right' },
  },
  gradientHero: {
    label: 'হিরো (গ্রেডিয়েন্ট, ছবি ডানে)', Component: X.GradientHero,
    fields: [text('headline', 'হেডলাইন (শুরু)'), text('highlight', 'হাইলাইট করা অংশ'), text('headlineEnd', 'হেডলাইন (শেষ)'), area('text', 'ছোট লেখা (শুরু)'), text('textHighlight', 'ছোট লেখার হাইলাইট'), text('textEnd', 'ছোট লেখা (শেষ)'),
      image('image', 'ছবি'), button, { key: 'headingColor', label: 'হেডলাইনের রং', type: 'color' }, { key: 'highlightColor', label: 'হাইলাইটের রং', type: 'color' }, { key: 'accentColor', label: 'ছোট লেখার হাইলাইট রং', type: 'color' }, { key: 'buttonColor', label: 'বাটনের রং', type: 'color' }, { key: 'gradFrom', label: 'গ্রেডিয়েন্ট শুরু', type: 'color' }, { key: 'gradTo', label: 'গ্রেডিয়েন্ট শেষ', type: 'color' }],
    defaultProps: { headline: 'আপনার হেডলাইন', buttonLabel: 'অর্ডার করুন' },
  },
  emojiPoints: {
    label: 'ইমোজি পয়েন্ট + ছবি', Component: X.EmojiPoints,
    fields: [heading, text('subtitle', 'সাব-টাইটেল'), list('items', 'পয়েন্টসমূহ', [text('icon', 'ইমোজি'), text('title', 'বোল্ড অংশ'), area('text', 'বিবরণ')]), image('image', 'ছবি'), button,
      { key: 'headingColor', label: 'শিরোনামের রং', type: 'color' }, { key: 'textColor', label: 'লেখার রং', type: 'color' }, { key: 'buttonColor', label: 'বাটনের রং', type: 'color' }, { key: 'bgColor', label: 'ব্যাকগ্রাউন্ড রং', type: 'color' }],
    defaultProps: { title: 'শিরোনাম', items: [{ icon: '✅', title: 'পয়েন্ট:', text: 'বিবরণ' }], buttonLabel: 'অর্ডার করুন' },
  },
  image: { label: 'বড় ছবি', Component: X.ImageBlock, fields: [image('image', 'ছবি'), text('caption', 'ক্যাপশন'), button], defaultProps: {} },
  price: {
    label: 'প্রাইস ব্লক', Component: X.PriceBlock,
    fields: [heading, text('oldLabel', 'আগের দামের লেবেল'), text('oldPrice', 'আগের দাম'), text('newLabel', 'অফার দামের লেবেল'), text('newPrice', 'অফার দাম'), text('note', 'নোট'), button],
    defaultProps: { newPrice: '০ টাকা' },
  },
  cards: {
    label: 'ফিচার কার্ড', Component: X.Cards,
    fields: [heading, text('subtitle', 'সাব-টাইটেল'), list('items', 'কার্ডসমূহ', [image('image', 'ছবি'), icon, text('title', 'শিরোনাম'), text('text', 'বিবরণ')]), button],
    defaultProps: { items: [{ icon: 'star', title: 'ফিচার' }] },
  },
  steps: { label: 'ধাপ / নম্বর লিস্ট', Component: X.Steps, fields: [heading, list('items', 'ধাপসমূহ', [text('title', 'শিরোনাম'), text('text', 'বিবরণ')]), button], defaultProps: { items: [{ title: 'প্রথম ধাপ' }] } },
  contact: { label: 'কল / মেসেজ বাটন', Component: X.Contact, fields: [heading, ...contact], defaultProps: { title: 'যোগাযোগ করুন' } },
  hero: {
    label: 'হিরো', Component: S.Hero,
    fields: [text('videoUrl', 'ভিডিও লিংক (YouTube / mp4)'), { key: 'image', label: 'ছবি (ভিডিও না থাকলে)', type: 'image' }, text('badge', 'ব্যাজ'), area('headline', 'হেডলাইন'), area('subheadline', 'সাব-হেডলাইন'),
      text('oldPrice', 'আগের দাম'), text('newPrice', 'অফার দাম'), text('saveText', 'সেভ লেখা'), text('trustLine', 'ট্রাস্ট লাইন'), button],
    defaultProps: { headline: 'আপনার হেডলাইন', buttonLabel: 'অর্ডার করুন' },
  },
  gallery: {
    label: 'ছবির গ্যালারি', Component: S.Gallery,
    fields: [heading, text('subtitle', 'সাব-টাইটেল'), images('images', 'ছবিসমূহ'), toggle('autoplay', 'অটো স্লাইড'), button],
    defaultProps: { title: 'গ্যালারি', images: [], autoplay: true },
  },
  features: {
    label: 'সুবিধা বক্স (USP)', Component: S.Features,
    fields: [heading, list('items', 'বক্সসমূহ', [icon, text('title', 'শিরোনাম'), text('text', 'বিবরণ')]), button],
    defaultProps: { items: [{ icon: 'truck', title: 'দ্রুত ডেলিভারি', text: '' }] },
  },
  benefits: {
    label: 'বেনিফিট লিস্ট', Component: S.Benefits,
    fields: [heading, list('items', 'পয়েন্টসমূহ', [text('text', 'পয়েন্ট')]), button],
    defaultProps: { title: 'কেন কিনবেন', items: [{ text: 'প্রথম সুবিধা' }] },
  },
  comparison: {
    label: 'তুলনা (✕ / ✓)', Component: S.Comparison,
    fields: [text('leftTitle', 'বাম শিরোনাম'), text('rightBadge', 'ডান ব্যাজ (ব্র্যান্ড)'), text('rightTitle', 'ডান শিরোনাম'), list('rows', 'সারিসমূহ', [text('left', '✕ অন্যরা'), text('right', '✓ আমরা')])],
    defaultProps: { leftTitle: 'অন্যরা যা দেয়', rightTitle: 'আমরা যা দেই', rows: [{ left: '', right: '' }] },
  },
  reviews: {
    label: 'ক্রেতার রিভিউ (স্ক্রিনশট)', Component: S.Reviews,
    fields: [heading, images('images', 'আসল রিভিউ স্ক্রিনশট'), toggle('autoplay', 'অটো স্লাইড')],
    defaultProps: { title: 'আমাদের ক্রেতারা কি বলছেন', images: [], autoplay: true },
  },
  offer: {
    label: 'বিশেষ অফার', Component: S.Offer,
    fields: [heading, area('subtitle', 'অফারের বিবরণ'), images('images', 'ছবিসমূহ'), toggle('autoplay', 'অটো স্লাইড'), button],
    defaultProps: { title: 'আপনার জন্য বিশেষ অফার', images: [], autoplay: true },
  },
  video: {
    label: 'ভিডিও', Component: S.VideoSection,
    fields: [heading, text('videoUrl', 'ভিডিও লিংক'), button], defaultProps: {},
  },
  text: {
    label: 'রিচ টেক্সট', Component: S.RichText,
    fields: [{ key: 'html', label: 'লেখা', type: 'richtext' }], defaultProps: { html: '<p>আপনার লেখা</p>' },
  },
  faq: {
    label: 'প্রশ্নোত্তর (FAQ)', Component: S.Faq,
    fields: [heading, list('items', 'প্রশ্নসমূহ', [text('question', 'প্রশ্ন'), area('answer', 'উত্তর')])],
    defaultProps: { title: 'সাধারণ প্রশ্ন', items: [{ question: '', answer: '' }] },
  },
  countdown: {
    label: 'কাউন্টডাউন', Component: S.Countdown,
    fields: [heading, { key: 'endsAt', label: 'অফার শেষের সময়', type: 'datetime' }], defaultProps: { title: 'অফার শেষ হতে বাকি' },
  },
  button: {
    label: 'অর্ডার বাটন', Component: S.Button,
    fields: [text('label', 'বাটন লেখা')], defaultProps: { label: 'অর্ডার করতে চাই' },
  },
  checkout: {
    label: 'চেকআউট ফর্ম', fixed: true,
    fields: [{ key: 'layout', label: 'লেআউট', type: 'select', options: ['', 'list'] }, text('productsTitle', 'প্রোডাক্ট অংশের শিরোনাম'), text('formTitle', 'ফর্মের শিরোনাম'), text('shippingTitle', 'ডেলিভারি শিরোনাম'), text('summaryTitle', 'সারসংক্ষেপ শিরোনাম'),
      text('paymentTitle', 'পেমেন্ট শিরোনাম'), area('paymentText', 'পেমেন্ট বিবরণ'), text('buttonLabel', 'কনফার্ম বাটন লেখা'), text('nameLabel', 'নামের লেবেল'), text('addressLabel', 'ঠিকানার লেবেল'), text('phoneLabel', 'ফোনের লেবেল'), toggle('showEmail', 'ইমেইল ফিল্ড'), toggle('showCoupon', 'কুপন বক্স')],
    defaultProps: {
      productsTitle: 'যে প্রোডাক্ট নিতে চান সেটি সিলেক্ট করুন', formTitle: 'অর্ডারের তথ্য', shippingTitle: 'ডেলিভারি এলাকা', summaryTitle: 'আপনার অর্ডার',
      paymentTitle: 'ক্যাশ অন হোম ডেলিভারি', paymentText: 'প্রোডাক্ট হাতে পেয়ে ভালোভাবে দেখে টাকা দিন।', buttonLabel: 'অর্ডার কনফার্ম করুন', showEmail: false, showCoupon: false,
    },
  },
}

export const STYLE_FIELDS = [
  { key: 'tint', label: 'প্রধান রঙের হালকা ব্যাকগ্রাউন্ড', type: 'toggle' },
  { key: 'bg', label: 'ব্যাকগ্রাউন্ড রং', type: 'color' },
  { key: 'bgImage', label: 'ব্যাকগ্রাউন্ড ছবি', type: 'image' },
  { key: 'textColor', label: 'লেখার রং', type: 'color' },
  { key: 'padding', label: 'উপর-নিচে ফাঁকা (px)', type: 'number' },
  { key: 'maxWidth', label: 'সর্বোচ্চ প্রস্থ (px)', type: 'number' },
]

export const newId = () => Math.random().toString(36).slice(2, 9)

export function newSection(type, props = {}, style = {}) {
  return { id: newId(), type, enabled: true, props: { ...SECTION_TYPES[type].defaultProps, ...props }, style }
}
