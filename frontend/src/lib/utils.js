import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs) {
  return twMerge(clsx(inputs))
}

export function formatPrice(amount) {
  return new Intl.NumberFormat('bn-BD', {
    style:    'currency',
    currency: 'BDT',
    maximumFractionDigits: 0,
  }).format(amount)
}

export function formatDate(dateStr) {
  return new Intl.DateTimeFormat('bn-BD', {
    year:  'numeric',
    month: 'short',
    day:   'numeric',
    hour:  '2-digit',
    minute:'2-digit',
  }).format(new Date(dateStr))
}

const bnNumber = n => new Intl.NumberFormat('bn-BD').format(n)

// Bengali relative time — "২ ঘণ্টা আগে", "৩ দিন আগে", "এইমাত্র"
export function timeAgo(dateStr) {
  const seconds = Math.max(0, Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000))

  if (seconds < 60) return 'এইমাত্র'
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${bnNumber(minutes)} মিনিট আগে`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${bnNumber(hours)} ঘণ্টা আগে`
  const days = Math.floor(hours / 24)
  if (days < 30) return `${bnNumber(days)} দিন আগে`
  const months = Math.floor(days / 30)
  if (months < 12) return `${bnNumber(months)} মাস আগে`
  const years = Math.floor(months / 12)
  return `${bnNumber(years)} বছর আগে`
}
