import { newSection } from './registry'
import { MORE_TEMPLATES } from './templates-more'

// Template 1 — "Seamless funnel": video hero, gallery, ✕/✓ comparison, review
// screenshots, special offer, then the order form. Images and video are left
// empty on purpose so each page gets the store's own.
const seamless = {
  key: 'seamless',
  name: 'সিমলেস ফানেল',
  description: 'ভিডিও হিরো · গ্যালারি · তুলনা · রিভিউ · অফার · অর্ডার ফর্ম',
  color: '#e46e8b',
  build: () => ({
    settings: { primary: '#e46e8b', dotted: true, stickyCta: true, stickyLabel: 'অর্ডার করুন', whatsapp: true, footerText: '', thankYouTitle: '', thankYouText: '' },
    sections: [
      newSection('hero', {
        videoUrl: '', badge: '১০০০+ ক্রেতা নিয়েছেন', headline: 'অস্বস্তি নিয়ে আর দুশ্চিন্তা নয়',
        subheadline: 'নরম ও টেকসই কাপড়ে তৈরি — প্রতিদিন ব্যবহারেও থাকবে সঠিক শেপ ও আরাম',
        oldPrice: '১,৬৯০৳', newPrice: '১,২৯০৳ মাত্র', saveText: 'সেভ ৪০০৳',
        trustLine: 'ক্যাশ অন ডেলিভারি · হাতে পেয়ে পেমেন্ট · ১০০% অরিজিনাল প্রোডাক্ট', buttonLabel: 'অর্ডার করুন',
      }),
      newSection('gallery', { title: 'প্রতিটি পণ্য', subtitle: 'আপনার আরামের কথা মাথায় রেখে ডিজাইন করা' }, { padding: 24 }),
      newSection('features', {
        items: [
          { icon: 'truck', title: 'দ্রুত হোম ডেলিভারি', text: 'সারাদেশে দ্রুত হোম ডেলিভারির ব্যবস্থা।' },
          { icon: 'cash', title: 'ক্যাশ অন ডেলিভারি', text: 'অগ্রিম নয়, পণ্য হাতে পেয়ে টাকা দিন।' },
        ],
        buttonLabel: 'অর্ডার করতে চাই',
      }, { padding: 12 }),
      newSection('comparison', {
        leftTitle: 'অন্যরা যা দেয়', rightBadge: 'আমাদের শপ', rightTitle: 'যা দেয়',
        rows: [
          { left: 'অর্ডারের পর দিনের পর দিন অপেক্ষা', right: 'দ্রুত ডেলিভারি, নিশ্চিন্তে থাকুন' },
          { left: 'সাইজ ভুল হলে বিপদে পড়তে হয়', right: 'সাইজ গাইড দেখে সঠিক ফিট' },
          { left: 'আগে টাকা দিয়ে ঝুঁকি নিতে হয়', right: 'পণ্য হাতে পেয়ে টাকা দিন' },
          { left: 'কাপড় নিম্নমানের, সারাদিন অস্বস্তি', right: 'সারাদিন নরম ও আরামদায়ক' },
          { left: 'কিছুদিনেই ঢিলা হয়ে যায়', right: 'ব্যবহার করলেও শেপ ঠিক থাকে' },
          { left: 'অভিযোগ করলে সমাধান নেই', right: 'সমস্যা হলে সহজ রিটার্ন বা এক্সচেঞ্জ' },
          { left: 'বাড়তি দাম দেখিয়ে ভুয়া ছাড়', right: 'স্বচ্ছ ও ন্যায্য দাম' },
        ],
      }),
      newSection('reviews'),
      newSection('offer', { subtitle: 'কম্বো একসাথে অর্ডার করলে পাচ্ছেন বিশেষ সুবিধা' }, { tint: true }),
      newSection('checkout'),
    ],
  }),
}

// Add further templates here.
export const TEMPLATES = [seamless, ...MORE_TEMPLATES]
