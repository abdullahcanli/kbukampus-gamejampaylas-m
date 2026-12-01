import { useState, useRef, useEffect } from 'react'
import { supabase } from './supabaseClient'
import { Turnstile } from '@marsidev/react-turnstile'
import { motion, AnimatePresence, useAnimation } from 'framer-motion'
import { Calendar, Users, ExternalLink, Download, CheckCircle2, AlertCircle, Clock, Image as ImageIcon, Lock, X, Mail, MessageSquare, ChevronDown, Terminal, ArrowUpRight, Cpu } from 'lucide-react'

const LIMITS = {
  takimAdi: 40,
  adSoyad: 60,
  ogrenciNo: 12,
  bolum: 80,
  telefon: 14,
  email: 100
}

const CONFIG = {
  eventTitle: 'KAMPÜS GAME JAM 2026',
  eventSubtitle: '36 saatlik kesintisiz geliştirme maratonunda ekibini kur, sıfırdan oyununu tasarla ve jüri karşısına çık.',
  deadlineText: 'SON BAŞVURU: 10 ARALIK 2026 // 23:59',
  deadlineISO: '2026-12-10T23:59:59+03:00',
  deadlineAfterText: 'Başvurular sona erdi',
  teamSize: 4,
  turnstileSiteKey: '',
  heroBgUrl: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&q=80&w=2000',
  clubInfo: {
    name: 'Karabük Üniversitesi - Yapay Zeka Kulübü',
    logoUrl: 'https://placehold.co/180x60/0c0c0f/f4f4f5?text=KULUP+LOGO',
    websiteUrl: 'https://yzkarabuk.net/'
  },
  socials: {
    instagram: 'https://www.instagram.com/yzkarabuk/',
    discord: '',
    email: 'kbuaiclub@gmail.com'
  },
  sponsors: [
    { id: 1, name: 'Sponsor 1', logoUrl: 'https://placehold.co/160x60/0c0c0f/a1a1aa?text=SPONSOR+1', url: 'https://example.com' },
    { id: 2, name: 'Sponsor 2', logoUrl: 'https://placehold.co/160x60/0c0c0f/a1a1aa?text=SPONSOR+2', url: 'https://example.com' },
    { id: 3, name: 'Sponsor 3', logoUrl: 'https://placehold.co/160x60/0c0c0f/a1a1aa?text=SPONSOR+3', url: 'https://example.com' }
  ],
  galleryPhotos: [
    { id: 1, title: 'Açılış Konuşması', url: 'https://placehold.co/800x600/0c0c0f/e4e4e7?text=Etkinlik+Fotografi+1' },
    { id: 2, title: 'Geliştirme Süreci', url: 'https://placehold.co/800x600/0c0c0f/e4e4e7?text=Etkinlik+Fotografi+2' },
    { id: 3, title: 'Jüri Sunumları', url: 'https://placehold.co/800x600/0c0c0f/e4e4e7?text=Etkinlik+Fotografi+3' },
    { id: 4, title: 'Ödül Töreni', url: 'https://placehold.co/800x600/0c0c0f/e4e4e7?text=Etkinlik+Fotografi+4' }
  ],
  faqs: [
    {
      question: 'Daha önce hiç oyun geliştirmedim, yine de katılabilir miyim?',
      answer: 'Evet. Game Jam etkinlikleri öğrenme ve üretme odaklıdır. Yazılım dışında 2D/3D çizim, ses tasarımı, hikâye kurgusu veya bölüm tasarımı alanlarında ilgi duyuyorsan katılıp bir ekibin parçası olabilirsin.'
    },
    {
      question: 'Takımım yok, bireysel başvuru yaparsam nasıl ilerlerim?',
      answer: 'Bireysel olarak başvurunu tamamladığında etkinlik başlangıcında diğer bireysel katılımcılarla tanışıp 4 kişilik takımlar kurabilmen için eşleşme alanı oluşturulacaktır.'
    },
    {
      question: 'Kendi bilgisayarımızı ve ekipmanlarımızı mı getirmemiz gerekiyor?',
      answer: 'Evet, geliştirme süreci boyunca kullanacağın dizüstü bilgisayarını, şarj aletini ve varsa grafik tablet veya kulaklık gibi kişisel ekipmanlarını yanında getirmen gerekmektedir.'
    },
    {
      question: 'Hangi oyun motorlarını veya hazır varlıkları (asset) kullanabiliriz?',
      answer: 'Unity, Unreal Engine, Godot veya web tabanlı dilediğin oyun motorunu kullanabilirsin. Önceden yazılmış hazır oyun şablonları yasaktır; ancak telif hakkı sorunu olmayan ücretsiz ses ve görsel paketleri (kaynak belirtmek şartıyla) kullanılabilir.'
    },
    {
      question: 'Etkinlik teması ne zaman açıklanacak ve katılım belgesi verilecek mi?',
      answer: 'Tema, etkinlik başlangıcında tüm katılımcılara aynı anda duyurulacaktır. 36 saatlik süreci tamamlayıp projesini jüriye sunan tüm katılımcılara e-posta adresleri üzerinden dijital katılım belgesi iletilecektir.'
    }
  ]
}

// tr saat dilimi (+03) kalan sure hesabi
function calcTimeLeft(targetISO) {
  const diff = new Date(targetISO).getTime() - Date.now()
  if (diff <= 0) return { finished: true, days: 0, hours: 0, minutes: 0, seconds: 0 }

  return {
    finished: false,
    days: Math.floor(diff / 86400000),
    hours: Math.floor((diff / 3600000) % 24),
    minutes: Math.floor((diff / 60000) % 60),
    seconds: Math.floor((diff / 1000) % 60)
  }
}

const pad2 = (n) => (n < 10 ? `0${n}` : `${n}`)

function emptyPerson() {
  return {
    ad_soyad: '',
    egitim_duzeyi: 'Lisans',
    bolum: '',
    sinif: '1. Sınıf',
    ogrenci_no: '',
    dogum_tarihi: '',
    telefon: '',
    email: ''
  }
}

function parseDbError(err) {
  const code = String(err?.code || 'UNKNOWN')
  const msg = `${err?.message || ''} ${err?.details || ''} ${err?.hint || ''}`.toLowerCase()

  if (code === '23505') {
    if (msg.includes('ogrenci_no')) {
      return { code, title: 'Mükerrer Öğrenci Numarası', message: 'Girilen öğrenci numaralarından biriyle sistemde zaten kayıtlı bir başvuru bulunuyor.' }
    }
    if (msg.includes('email')) {
      return { code, title: 'Mükerrer E-posta Adresi', message: 'Girilen e-posta adreslerinden biriyle daha önce başvuru yapılmış.' }
    }
    if (msg.includes('telefon')) {
      return { code, title: 'Mükerrer Telefon Numarası', message: 'Girilen telefon numaralarından biri sistemde zaten kayıtlı.' }
    }
    if (msg.includes('takim_adi')) {
      return { code, title: 'Bu Takım Adı Kullanımda', message: 'Seçtiğiniz takım adı başka bir ekip tarafından alınmış, farklı bir takım adı belirleyin.' }
    }
    return { code, title: 'Kayıt Zaten Mevcut', message: 'Girilen öğrenci numarası, e-posta, telefon veya takım adı ile daha önce başvuru yapılmış.' }
  }

  if (code === '23514') {
    if (msg.includes('ogrenci_no')) {
      return { code, title: 'Geçersiz Öğrenci Numarası Formatı', message: 'Öğrenci numaranızı harf veya boşluk kullanmadan, yalnızca rakamlarla eksiksiz girin.' }
    }
    if (msg.includes('telefon')) {
      return { code, title: 'Geçersiz Telefon Formatı', message: 'Telefon numaranızı 05XX XXX XX XX formatında geçerli bir numara olarak girin.' }
    }
    if (msg.includes('email')) {
      return { code, title: 'Geçersiz E-posta Formatı', message: 'Lütfen geçerli bir e-posta adresi girdiğinizden emin olun.' }
    }
    if (msg.includes('dogum_tarihi')) {
      return { code, title: 'Geçersiz Doğum Tarihi', message: 'Girdiğiniz doğum tarihi etkinlik katılım kurallarına uygun değil.' }
    }
    if (msg.includes('sinif') || msg.includes('egitim_duzeyi')) {
      return { code, title: 'Geçersiz Eğitim Bilgisi', message: 'Seçilen eğitim düzeyi veya sınıf bilgisi kabul edilmedi.' }
    }
    return { code, title: 'Veri Formatı Uygun Değil', message: 'Girdiğiniz bilgilerden biri istenen formata uymuyor. Numara, tarih ve metin alanlarını kontrol edin.' }
  }

  if (code === '23502') {
    return { code, title: 'Eksik Zorunlu Alan', message: 'Formdaki zorunlu alanlardan biri boş gönderildi. Lütfen tüm kutucukları kontrol edin.' }
  }
  if (code === '22001') {
    return { code, title: 'Metin Çok Uzun', message: 'Alanlardan birine izin verilenden daha uzun bir metin girdiniz. Lütfen kısaltıp tekrar deneyin.' }
  }
  if (code === '22007' || code === '22008' || code === '22P02') {
    return { code, title: 'Geçersiz Veri veya Tarih Formatı', message: 'Doğum tarihi veya sayısal alanlardan biri geçerli bir formatta değil.' }
  }
  if (code === '23503') {
    return { code, title: 'İlişkili Kayıt Hatası', message: 'Gönderilen referans bilgilerinden biri sistemde bulunamadı.' }
  }
  if (code === '42501' || msg.includes('permission denied') || msg.includes('row-level security')) {
    return { code, title: 'Veritabanı Yetki Hatası (RLS)', message: 'Sunucu kayıt yetkisi reddedildi. Lütfen organizasyon ekibine bu hata kodunu iletin.' }
  }
  if (msg.includes('jwt') || msg.includes('apikey') || code === 'PGRST301') {
    return { code: 'AUTH_KEY', title: 'Sunucu Anahtar Hatası', message: 'Bağlantı anahtarı doğrulanamadı. Sayfayı yenileyip tekrar deneyin.' }
  }
  if (code === 'PGRST204' || code === '42703' || code === '42P01') {
    return { code, title: 'Sistem Şema Uyuşmazlığı', message: 'Form alanlarından biri veritabanı tablosuyla eşleşmiyor. Organizasyon ekibine bu kodu iletin.' }
  }
  if (code === '429' || msg.includes('too many requests') || msg.includes('rate limit')) {
    return { code: '429', title: 'Çok Fazla Deneme Yapıldı', message: 'Kısa sürede çok fazla başvuru isteği gönderildi. Lütfen 1 dakika bekleyip tekrar deneyin.' }
  }
  if (msg.includes('failed to fetch') || msg.includes('networkerror') || msg.includes('load failed')) {
    return { code: 'NET_ERR', title: 'İnternet Bağlantı Hatası', message: 'Sunucuya ulaşılamadı. İnternet bağlantınızı kontrol edip tekrar deneyin.' }
  }
  if (msg.includes('timeout') || code === '57014' || code === '504') {
    return { code: 'TIMEOUT', title: 'Sunucu Zaman Aşımı', message: 'Bağlantı zaman aşımına uğradı. Birkaç saniye sonra tekrar göndermeyi deneyin.' }
  }

  return {
    code,
    title: 'Başvuru Kaydedilemedi',
    message: err?.message || 'Beklenmeyen bir sistem hatası oluştu. Sorun devam ederse kulüp iletişim kanallarından bize ulaşın.'
  }
}

function MemberInputs({ data, onChange, compact = false }) {
  const inputCls = compact
    ? 'w-full bg-[#0c0c0f] border border-zinc-800 focus:border-orange-500 rounded-sm px-3 py-2.5 text-sm text-white outline-none'
    : 'w-full bg-zinc-950 border border-zinc-800 focus:border-orange-500 rounded-sm px-4 py-3 text-white outline-none transition'
  const labelCls = compact
    ? 'block text-xs font-semibold text-zinc-300 mb-1'
    : 'block text-xs font-semibold text-zinc-300 mb-1.5'

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div>
        <label className={labelCls}>İsim – Soyisim *</label>
        <input
          type="text"
          required
          maxLength={LIMITS.adSoyad}
          value={data.ad_soyad}
          onChange={(e) => onChange('ad_soyad', e.target.value)}
          className={inputCls}
        />
      </div>

      <div>
        <label className={labelCls}>Öğrenci Numarası *</label>
        <input
          type="text"
          inputMode="numeric"
          required
          maxLength={LIMITS.ogrenciNo}
          value={data.ogrenci_no}
          onChange={(e) => onChange('ogrenci_no', e.target.value.replace(/\D/g, ''))}
          className={`${inputCls} font-mono`}
        />
      </div>

      <div>
        <label className={labelCls}>Eğitim Düzeyi *</label>
        <select value={data.egitim_duzeyi} onChange={(e) => onChange('egitim_duzeyi', e.target.value)} className={inputCls}>
          <option value="Lisans">Lisans</option>
          <option value="Ön Lisans">Ön Lisans</option>
        </select>
      </div>

      <div>
        <label className={labelCls}>Sınıf *</label>
        <select value={data.sinif} onChange={(e) => onChange('sinif', e.target.value)} className={inputCls}>
          <option value="Hazırlık">Hazırlık</option>
          <option value="1. Sınıf">1. Sınıf</option>
          <option value="2. Sınıf">2. Sınıf</option>
          <option value="3. Sınıf">3. Sınıf</option>
          <option value="4. Sınıf">4. Sınıf</option>
        </select>
      </div>

      <div className="sm:col-span-2">
        <label className={labelCls}>Bölüm *</label>
        <input
          type="text"
          required
          maxLength={LIMITS.bolum}
          value={data.bolum}
          onChange={(e) => onChange('bolum', e.target.value)}
          placeholder={compact ? '' : 'Örn: Bilgisayar Mühendisliği'}
          className={inputCls}
        />
      </div>

      <div>
        <label className={labelCls}>Doğum Tarihi (GSB Bildirimi İçin) *</label>
        <input
          type="date"
          required
          min="1985-01-01"
          max="2010-12-31"
          value={data.dogum_tarihi}
          onChange={(e) => onChange('dogum_tarihi', e.target.value)}
          className={`${inputCls} [color-scheme:dark]`}
        />
      </div>

      <div>
        <label className={labelCls}>Telefon Numarası *</label>
        <input
          type="tel"
          required
          maxLength={LIMITS.telefon}
          placeholder={compact ? '' : '05XX XXX XX XX'}
          value={data.telefon}
          onChange={(e) => onChange('telefon', e.target.value.replace(/[^\d\s]/g, ''))}
          className={`${inputCls} font-mono`}
        />
      </div>

      <div className="sm:col-span-2">
        <label className={labelCls}>
          Aktif E-posta Adresi * <span className="text-xs text-orange-400 font-normal">(Katılım belgesi bu adrese gönderilecektir)</span>
        </label>
        <input
          type="email"
          required
          maxLength={LIMITS.email}
          value={data.email}
          onChange={(e) => onChange('email', e.target.value)}
          className={inputCls}
        />
      </div>
    </div>
  )
}

export default function App() {
  const formRef = useRef(null)
  const formAnim = useAnimation()

  const [katilimSekli, setKatilimSekli] = useState('Bireysel')
  const [takimAdi, setTakimAdi] = useState('')
  const [kaptan, setKaptan] = useState(emptyPerson)
  const [uyeler, setUyeler] = useState([])

  const [kvkkOnay, setKvkkOnay] = useState(false)
  const [gsbOnay, setGsbOnay] = useState(false)
  const [captchaToken, setCaptchaToken] = useState('')
  const [botTrap, setBotTrap] = useState('')

  const [loading, setLoading] = useState(false)
  const [status, setStatus] = useState({ type: '', title: '', message: '', code: '' })
  const [kvkkModal, setKvkkModal] = useState(false)
  const [openFaq, setOpenFaq] = useState(0)

  const [countdown, setCountdown] = useState(() => calcTimeLeft(CONFIG.deadlineISO))
  const isClosed = countdown.finished

  useEffect(() => {
    const id = setInterval(() => {
      setCountdown(calcTimeLeft(CONFIG.deadlineISO))
    }, 1000)
    return () => clearInterval(id)
  }, [])

  function jumpToForm() {
    if (!formRef.current) return
    const targetY = formRef.current.getBoundingClientRect().top + window.scrollY - 64
    const startY = window.scrollY
    const diff = targetY - startY
    let start = null

    function step(ts) {
      if (!start) start = ts
      const t = Math.min((ts - start) / 700, 1)
      const ease = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
      window.scrollTo(0, startY + diff * ease)
      if (t < 1) requestAnimationFrame(step)
    }

    requestAnimationFrame(step)
    formAnim.start({
      y: [16, 0],
      opacity: [0.7, 1],
      transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] }
    })
  }

  function switchMode(tip) {
    setKatilimSekli(tip)
    setStatus({ type: '', title: '', message: '', code: '' })
    setUyeler(tip === 'Takım' ? Array.from({ length: CONFIG.teamSize - 1 }, emptyPerson) : [])
  }

  function patchKaptan(field, val) {
    setKaptan((prev) => ({ ...prev, [field]: val }))
  }

  function patchUye(idx, field, val) {
    setUyeler((prev) => prev.map((item, i) => (i === idx ? { ...item, [field]: val } : item)))
  }

  async function savePhoto(url, name) {
    try {
      const res = await fetch(url)
      const blob = await res.blob()
      const a = document.createElement('a')
      a.href = URL.createObjectURL(blob)
      a.download = `${name}.jpg`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
    } catch {
      window.open(url, '_blank')
    }
  }

  async function onSubmit(e) {
    e.preventDefault()
    setStatus({ type: '', title: '', message: '', code: '' })

    if (new Date() > new Date(CONFIG.deadlineISO)) {
      setCountdown(calcTimeLeft(CONFIG.deadlineISO))
      setStatus({ type: 'error', title: 'Süre Doldu', message: 'Başvuru süresi sona ermiştir.', code: 'DEADLINE_PASSED' })
      return
    }

    if (botTrap) return

    if (!captchaToken) {
      setStatus({ type: 'error', title: 'Doğrulama Eksik', message: 'Lütfen güvenlik doğrulamasını tamamlayın.', code: 'CAPTCHA_MISSING' })
      return
    }

    if (!kvkkOnay || !gsbOnay) {
      setStatus({ type: 'error', title: 'Onay Gerekli', message: 'Devam edebilmek için KVKK ve GSB onay kutucuklarının ikisini de işaretlemelisiniz.', code: 'CONSENT_REQUIRED' })
      return
    }

    const cleanTakimAdi = takimAdi.replace(/\s+/g, ' ').trim()
    if (katilimSekli === 'Takım') {
      if (cleanTakimAdi.length < 2 || cleanTakimAdi.length > LIMITS.takimAdi) {
        setStatus({ type: 'error', title: 'Geçersiz Takım Adı', message: `Takım adı 2 ile ${LIMITS.takimAdi} karakter arasında olmalıdır.`, code: 'INVALID_TEAM_NAME' })
        return
      }
    }

    // tarayici konsolundan maxlength kaldirilirsa diye sunucu oncesi boyut ve format kilidi
    const allMembers = katilimSekli === 'Takım' ? [kaptan, ...uyeler] : [kaptan]
    const nameRegex = /^[a-zA-ZçğıöşüÇĞİÖŞÜ]{2,}(\s+[a-zA-ZçğıöşüÇĞİÖŞÜ]{2,})+$/
    const studentNoRegex = /^\d{9,12}$/
    const phoneRegex = /^05[0-9]{9}$/

    for (let i = 0; i < allMembers.length; i++) {
      const m = allMembers[i]
      const label = katilimSekli === 'Takım' ? `${i + 1}. Üye` : 'Katılımcı'

      const cleanName = m.ad_soyad.replace(/\s+/g, ' ').trim()
      const cleanBolum = m.bolum.replace(/\s+/g, ' ').trim()
      const cleanNo = m.ogrenci_no.trim()
      const cleanPhone = m.telefon.replace(/\s+/g, '')
      const cleanEmail = m.email.trim().toLowerCase()

      if (
        cleanName.length > LIMITS.adSoyad ||
        cleanBolum.length > LIMITS.bolum ||
        cleanNo.length > LIMITS.ogrenciNo ||
        cleanPhone.length > LIMITS.telefon ||
        cleanEmail.length > LIMITS.email
      ) {
        setStatus({ type: 'error', title: 'Karakter Sınırı Aşıldı', message: `${label} alanlarından birinde izin verilen karakter limiti aşıldı.`, code: 'DATA_TOO_LONG' })
        return
      }

      if (!nameRegex.test(cleanName)) {
        setStatus({ type: 'error', title: 'Geçersiz Ad Soyad', message: `${label} için ad ve soyadı aralarında boşluk olacak şekilde eksiksiz girin.`, code: 'INVALID_NAME' })
        return
      }
      if (!studentNoRegex.test(cleanNo)) {
        setStatus({ type: 'error', title: 'Geçersiz Öğrenci Numarası', message: `${label} öğrenci numarası yalnızca rakamlardan (9–12 hane) oluşmalıdır.`, code: 'INVALID_STUDENT_NO' })
        return
      }
      if (cleanBolum.length < 3) {
        setStatus({ type: 'error', title: 'Geçersiz Bölüm Adı', message: `${label} için geçerli bir bölüm adı girin.`, code: 'INVALID_DEPT' })
        return
      }
      if (!phoneRegex.test(cleanPhone) || /^05(\d)\1{8}$/.test(cleanPhone)) {
        setStatus({ type: 'error', title: 'Geçersiz Telefon Numarası', message: `${label} telefon numarası 05XX XXX XX XX formatında geçerli bir numara olmalıdır.`, code: 'INVALID_PHONE' })
        return
      }
    }

    if (katilimSekli === 'Takım') {
      if (uyeler.length + 1 !== CONFIG.teamSize) {
        setStatus({ type: 'error', title: 'Eksik Takım Üyesi', message: `Takımlar tam ${CONFIG.teamSize} kişiden oluşmalıdır.`, code: 'TEAM_SIZE_ERR' })
        return
      }

      const nos = allMembers.map((m) => m.ogrenci_no.trim())
      const mails = allMembers.map((m) => m.email.trim().toLowerCase())
      const phones = allMembers.map((m) => m.telefon.replace(/\s+/g, ''))

      if (new Set(nos).size !== nos.length) {
        setStatus({ type: 'error', title: 'Aynı Öğrenci Numarası Girildi', message: 'Takım üyeleri arasında aynı öğrenci numarası birden fazla kez kullanılamaz.', code: 'DUPLICATE_IN_FORM' })
        return
      }
      if (new Set(mails).size !== mails.length) {
        setStatus({ type: 'error', title: 'Aynı E-posta Adresi Girildi', message: 'Her takım üyesi için farklı ve aktif bir e-posta adresi girilmelidir.', code: 'DUPLICATE_EMAIL_IN_FORM' })
        return
      }
      if (new Set(phones).size !== phones.length) {
        setStatus({ type: 'error', title: 'Aynı Telefon Numarası Girildi', message: 'Her takım üyesi için farklı bir telefon numarası girilmelidir.', code: 'DUPLICATE_PHONE_IN_FORM' })
        return
      }
    }

    setLoading(true)

    const normalizeMember = (m) => ({
      ...m,
      ad_soyad: m.ad_soyad.replace(/\s+/g, ' ').trim(),
      bolum: m.bolum.replace(/\s+/g, ' ').trim(),
      ogrenci_no: m.ogrenci_no.trim(),
      telefon: m.telefon.replace(/\s+/g, ''),
      email: m.email.trim().toLowerCase()
    })

    const payload = [
      {
        katilim_sekli: katilimSekli,
        takim_adi: katilimSekli === 'Takım' ? cleanTakimAdi : null,
        rol: katilimSekli === 'Takım' ? 'Takım Kaptanı' : 'Bireysel',
        ...normalizeMember(kaptan),
        kvkk_onay: kvkkOnay,
        gsb_onay: gsbOnay
      },
      ...(katilimSekli === 'Takım'
        ? uyeler.map((u) => ({
            katilim_sekli: 'Takım',
            takim_adi: cleanTakimAdi,
            rol: 'Takım Üyesi',
            ...normalizeMember(u),
            kvkk_onay: kvkkOnay,
            gsb_onay: gsbOnay
          }))
        : [])
    ]

    const { error } = await supabase.from('basvurular').insert(payload)
    setLoading(false)

    if (error) {
      const parsed = parseDbError(error)
      setStatus({ type: 'error', title: parsed.title, message: parsed.message, code: parsed.code })
      return
    }

    setStatus({
      type: 'success',
      title: 'Başvuru Kaydedildi',
      message: 'Başvurunuz başarıyla alındı! Katılım belgeniz ve bilgilendirmeler e-posta adresinize iletilecektir.',
      code: 'OK_201'
    })
    setTakimAdi('')
    setKaptan(emptyPerson())
    setUyeler(katilimSekli === 'Takım' ? Array.from({ length: CONFIG.teamSize - 1 }, emptyPerson) : [])
    setKvkkOnay(false)
    setGsbOnay(false)
  }

  return (
    <div className="min-h-screen bg-[#08080a] text-zinc-100 font-sans selection:bg-orange-500 selection:text-black overflow-x-hidden">
      <header className="border-b border-zinc-800 bg-[#08080a]/95 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 h-18 flex items-center justify-between gap-4">
          <a href={CONFIG.clubInfo.websiteUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 group" title="Kulüp Web Sitesine Git">
            <img src={CONFIG.clubInfo.logoUrl} alt={CONFIG.clubInfo.name} className="h-10 rounded-sm border border-zinc-800 object-contain transition group-hover:border-orange-500/60" />
            <div className="hidden md:flex flex-col">
              <span className="text-xs font-mono uppercase tracking-wider text-orange-500">ORG // KBÜ-YZK</span>
              <span className="inline-flex items-center gap-1 text-sm font-semibold text-zinc-200 group-hover:text-white transition">
                {CONFIG.clubInfo.name}
                <ExternalLink className="w-3.5 h-3.5 text-zinc-500 group-hover:text-orange-400" />
              </span>
            </div>
          </a>

          <nav className="flex items-center gap-5 text-xs font-mono uppercase tracking-wider text-zinc-400">
            <a href="#sponsorlar" className="hidden sm:inline hover:text-orange-400 transition">01.Sponsorlar</a>
            <a href="#basvuru" className="hidden md:inline hover:text-orange-400 transition">02.Kayıt</a>
            <a href="#galeri" className="hidden sm:inline hover:text-orange-400 transition">03.Galeri</a>
            <a href="#sss" className="hidden sm:inline hover:text-orange-400 transition">04.SSS</a>

            <div className="flex items-center gap-1.5 border-l border-zinc-800 pl-4">
              {CONFIG.socials.instagram && (
                <a href={CONFIG.socials.instagram} target="_blank" rel="noopener noreferrer" className="p-2 text-zinc-400 hover:text-orange-400 transition" title="Instagram">
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="20" height="20" x="2" y="2" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/></svg>
                </a>
              )}
              {CONFIG.socials.discord && (
                <a href={CONFIG.socials.discord} target="_blank" rel="noopener noreferrer" className="p-2 text-zinc-400 hover:text-orange-400 transition" title="Discord Topluluğu">
                  <MessageSquare className="w-4 h-4" />
                </a>
              )}
            </div>

            <button onClick={jumpToForm} className="bg-orange-500 hover:bg-orange-400 text-black font-bold px-4 py-2 rounded-sm transition cursor-pointer flex items-center gap-1.5">
              <span>{isClosed ? 'DURUM' : 'BAŞVUR'}</span>
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </nav>
        </div>
      </header>

      <section className="relative min-h-[82vh] flex items-center py-20 px-4 overflow-hidden border-b border-zinc-800 bg-[#08080a]">
        <div className="absolute inset-0 z-0 bg-cover bg-center bg-no-repeat opacity-30 grayscale contrast-125" style={{ backgroundImage: `url(${CONFIG.heroBgUrl})` }} />
        <div
          className="absolute inset-0 z-10 opacity-25"
          style={{
            backgroundImage: 'linear-gradient(to right, #27272a 1px, transparent 1px), linear-gradient(to bottom, #27272a 1px, transparent 1px)',
            backgroundSize: '48px 48px'
          }}
        />
        <div className="absolute inset-0 bg-linear-to-t from-[#08080a] via-[#08080a]/60 to-[#08080a]/85 z-10" />

        <div className="relative max-w-6xl mx-auto w-full z-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6 text-left">
            <motion.div
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.45 }}
              className="inline-flex items-center gap-3 px-3.5 py-1.5 rounded-sm bg-zinc-950/90 border border-zinc-800 text-xs font-mono tracking-wider uppercase"
            >
              <span className={`w-2 h-2 rounded-full ${isClosed ? 'bg-rose-500' : 'bg-emerald-400 animate-pulse'}`} />
              <span className="text-zinc-300">{isClosed ? 'OTURUM KAPALI // BAŞVURULAR BİTTİ' : 'KAYITLAR AÇIK // JAM v2026.1'}</span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.08 }}
              className="text-5xl sm:text-7xl font-black tracking-tight text-white leading-[0.95] uppercase"
            >
              {CONFIG.eventTitle}
            </motion.h1>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.55, delay: 0.16 }}
              className="text-base sm:text-xl text-zinc-300 max-w-xl font-normal leading-relaxed border-l-2 border-orange-500 pl-4"
            >
              {CONFIG.eventSubtitle}
            </motion.p>

            <div className="grid grid-cols-3 gap-3 max-w-lg pt-1 font-mono">
              <div className="bg-zinc-950/90 border border-zinc-800 px-3.5 py-2.5 rounded-sm">
                <div className="text-[10px] text-zinc-500 uppercase">SÜRE</div>
                <div className="text-sm sm:text-base font-bold text-white">36 SAAT</div>
              </div>
              <div className="bg-zinc-950/90 border border-zinc-800 px-3.5 py-2.5 rounded-sm">
                <div className="text-[10px] text-zinc-500 uppercase">EKİP BOYUTU</div>
                <div className="text-sm sm:text-base font-bold text-white">{CONFIG.teamSize} KİŞİ</div>
              </div>
              <div className="bg-zinc-950/90 border border-zinc-800 px-3.5 py-2.5 rounded-sm">
                <div className="text-[10px] text-zinc-500 uppercase">KATILIM</div>
                <div className="text-sm sm:text-base font-bold text-orange-400">ÜCRETSİZ</div>
              </div>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.25 }}
              className="pt-2 flex flex-wrap items-center gap-4"
            >
              {!isClosed && (
                <button
                  onClick={jumpToForm}
                  className="bg-orange-500 hover:bg-orange-400 active:translate-y-0.5 text-black text-base font-black uppercase tracking-wider px-8 py-4 rounded-sm transition cursor-pointer flex items-center gap-2.5"
                >
                  <Terminal className="w-5 h-5" />
                  <span>Kayıt Formuna Geç</span>
                </button>
              )}

              <div className={`inline-flex items-center gap-2 px-4 py-3.5 rounded-sm text-xs font-mono tracking-wider border bg-zinc-950/90 ${isClosed ? 'text-rose-400 border-rose-800/70' : 'text-zinc-300 border-zinc-800'}`}>
                <Calendar className="w-4 h-4 text-orange-500" />
                <span>{isClosed ? 'BAŞVURU SÜRESİ DOLDU' : CONFIG.deadlineText}</span>
              </div>
            </motion.div>
          </div>

          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.2 }} className="lg:col-span-5">
            <div className="bg-[#0c0c0f]/95 border border-zinc-800 rounded-sm p-6 sm:p-7 relative shadow-2xl">
              <span className="absolute top-0 left-0 w-3 h-3 border-t-2 border-l-2 border-orange-500" />
              <span className="absolute top-0 right-0 w-3 h-3 border-t-2 border-r-2 border-orange-500" />
              <span className="absolute bottom-0 left-0 w-3 h-3 border-b-2 border-l-2 border-orange-500" />
              <span className="absolute bottom-0 right-0 w-3 h-3 border-b-2 border-r-2 border-orange-500" />

              <div className="flex items-center justify-between border-b border-zinc-800 pb-3 mb-5 font-mono text-xs">
                <span className="text-orange-500 flex items-center gap-1.5 font-bold">
                  <Clock className="w-4 h-4" />
                  SON BAŞVURU SAYACI
                </span>
                <span className="text-zinc-500">UTC+03:00</span>
              </div>

              {countdown.finished ? (
                <div className="py-8 px-4 bg-zinc-950 border border-rose-500/40 rounded-sm text-center space-y-2">
                  <div className="text-xs font-mono uppercase tracking-widest text-rose-400">DURUM BİLDİRİMİ</div>
                  <div className="text-xl sm:text-2xl font-black text-white tracking-tight">{CONFIG.deadlineAfterText}</div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="grid grid-cols-4 gap-2.5 font-mono text-center">
                    <div className="bg-zinc-950 border border-zinc-800 py-4 px-2 rounded-sm">
                      <div className="text-2xl sm:text-4xl font-black text-white">{pad2(countdown.days)}</div>
                      <div className="text-[10px] text-zinc-500 uppercase mt-1">GÜN</div>
                    </div>
                    <div className="bg-zinc-950 border border-zinc-800 py-4 px-2 rounded-sm">
                      <div className="text-2xl sm:text-4xl font-black text-white">{pad2(countdown.hours)}</div>
                      <div className="text-[10px] text-zinc-500 uppercase mt-1">SAAT</div>
                    </div>
                    <div className="bg-zinc-950 border border-zinc-800 py-4 px-2 rounded-sm">
                      <div className="text-2xl sm:text-4xl font-black text-white">{pad2(countdown.minutes)}</div>
                      <div className="text-[10px] text-zinc-500 uppercase mt-1">DAKİKA</div>
                    </div>
                    <div className="bg-zinc-950 border border-orange-500/40 py-4 px-2 rounded-sm">
                      <div className="text-2xl sm:text-4xl font-black text-orange-500">{pad2(countdown.seconds)}</div>
                      <div className="text-[10px] text-orange-400/80 uppercase mt-1">SANİYE</div>
                    </div>
                  </div>
                  <p className="text-xs font-mono text-zinc-400 flex items-center justify-between pt-1">
                    <span>KAPANIŞ: 10 ARALIK 2026 - 23:59</span>
                    <span className="text-emerald-400">KAYIT AÇIK</span>
                  </p>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      </section>

      <section id="sponsorlar" className="py-16 px-4 border-b border-zinc-800 bg-[#0b0b0e]">
        <div className="max-w-6xl mx-auto space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-zinc-800/80 pb-4">
            <div>
              <span className="text-xs font-mono uppercase tracking-widest text-orange-500">01 // DESTEKÇİLER</span>
              <h2 className="text-2xl font-black text-white uppercase tracking-tight mt-1">Etkinlik Sponsorlarımız</h2>
            </div>
            <span className="text-xs font-mono text-zinc-500">PARTNER_LIST // 2026</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {CONFIG.sponsors.map((sp) => (
              <a
                key={sp.id}
                href={sp.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group bg-zinc-950 border border-zinc-800 hover:border-orange-500 p-6 rounded-sm transition flex items-center justify-between gap-4"
                title={`${sp.name} web sitesini ziyaret et`}
              >
                <img src={sp.logoUrl} alt={sp.name} className="h-11 object-contain opacity-80 group-hover:opacity-100 transition" />
                <ExternalLink className="w-4 h-4 text-zinc-600 group-hover:text-orange-500 transition shrink-0" />
              </a>
            ))}
          </div>
        </div>
      </section>

      <section ref={formRef} id="basvuru" className="py-24 px-4 border-b border-zinc-800 bg-[#08080a]">
        <div className="max-w-3xl mx-auto">
          <div className="mb-10 border-b border-zinc-800 pb-5 space-y-2">
            <span className="text-xs font-mono uppercase tracking-widest text-orange-500">02 // KAYIT TERMİNALİ</span>
            <h2 className="text-3xl sm:text-4xl font-black text-white uppercase tracking-tight">Yarışma Başvuru Formu</h2>
            <p className="text-zinc-400 text-sm">Resmi GSB bildirimleri ve dijital katılım belgesi düzenlemesi için tüm alanları eksiksiz doldurun.</p>
          </div>

          {isClosed ? (
            <div className="bg-[#0c0c0f] border border-zinc-800 rounded-sm p-12 text-center space-y-5">
              <div className="w-14 h-14 rounded-sm bg-rose-500/10 border border-rose-500/40 text-rose-400 flex items-center justify-center mx-auto">
                <Lock className="w-7 h-7" />
              </div>
              <h3 className="text-2xl font-black text-white uppercase">Başvurular Sona Ermiştir</h3>
              <p className="text-zinc-400 max-w-md mx-auto text-sm leading-relaxed">
                {CONFIG.eventTitle} için belirlenen son başvuru tarihi dolmuştur. Güncel duyurular ve sonuçlar için kulüp sosyal medya hesaplarımızı takip edebilirsiniz.
              </p>
            </div>
          ) : (
            <motion.div animate={formAnim}>
              <form onSubmit={onSubmit} className="bg-[#0c0c0f] border border-zinc-800 rounded-sm p-6 sm:p-10 space-y-8 relative">
                <span className="absolute top-0 left-0 w-2.5 h-2.5 border-t-2 border-l-2 border-orange-500" />
                <span className="absolute top-0 right-0 w-2.5 h-2.5 border-t-2 border-r-2 border-orange-500" />

                <div className="space-y-3">
                  <label className="block text-xs font-mono uppercase tracking-wider text-zinc-400">02.1 // Katılım Türü Seçimi</label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => switchMode('Bireysel')}
                      className={`py-3.5 px-4 rounded-sm border font-bold text-sm flex items-center justify-center gap-2 transition cursor-pointer ${
                        katilimSekli === 'Bireysel'
                          ? 'bg-orange-500/15 border-orange-500 text-orange-400'
                          : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:border-zinc-600 hover:text-zinc-200'
                      }`}
                    >
                      Bireysel Katılım
                    </button>
                    <button
                      type="button"
                      onClick={() => switchMode('Takım')}
                      className={`py-3.5 px-4 rounded-sm border font-bold text-sm flex items-center justify-center gap-2 transition cursor-pointer ${
                        katilimSekli === 'Takım'
                          ? 'bg-orange-500/15 border-orange-500 text-orange-400'
                          : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:border-zinc-600 hover:text-zinc-200'
                      }`}
                    >
                      <Users className="w-4 h-4" />
                      Takım ({CONFIG.teamSize} Kişi)
                    </button>
                  </div>
                </div>

                {katilimSekli === 'Takım' && (
                  <div>
                    <label className="block text-xs font-mono uppercase tracking-wider text-zinc-300 mb-1.5">Takım Adı *</label>
                    <input
                      type="text"
                      required
                      maxLength={LIMITS.takimAdi}
                      value={takimAdi}
                      onChange={(e) => setTakimAdi(e.target.value)}
                      placeholder="Örn: Karabük Byte"
                      className="w-full bg-zinc-950 border border-zinc-800 focus:border-orange-500 rounded-sm px-4 py-3 text-white outline-none transition"
                    />
                  </div>
                )}

                <div className="space-y-4">
                  <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
                    <h3 className="text-sm font-mono uppercase tracking-wider font-bold text-orange-500 flex items-center gap-2">
                      <Cpu className="w-4 h-4" />
                      {katilimSekli === 'Takım' ? '02.2 // 1. Üye (Takım Kaptanı)' : '02.2 // Katılımcı Bilgileri'}
                    </h3>
                  </div>

                  <MemberInputs data={kaptan} onChange={patchKaptan} />
                </div>

                {katilimSekli === 'Takım' && (
                  <div className="space-y-5">
                    {uyeler.map((uye, idx) => (
                      <div key={idx} className="bg-zinc-950 border border-zinc-800 rounded-sm p-5 space-y-4">
                        <div className="border-b border-zinc-800 pb-2">
                          <h4 className="font-mono text-xs uppercase tracking-wider font-bold text-orange-400">
                            02.{idx + 3} // {idx + 2}. Takım Üyesi
                          </h4>
                        </div>
                        <MemberInputs data={uye} onChange={(f, v) => patchUye(idx, f, v)} compact />
                      </div>
                    ))}
                  </div>
                )}

                <div className="space-y-4 pt-4 border-t border-zinc-800">
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input type="checkbox" checked={kvkkOnay} onChange={(e) => setKvkkOnay(e.target.checked)} className="mt-1 w-4 h-4 rounded-sm accent-orange-500 cursor-pointer" />
                    <span className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                      Hackathon başvuru ve organizasyon süreçlerinin yürütülmesi, tarafımla iletişime geçilmesi ve katılım belgemin iletilmesi amacıyla kişisel verilerimin{' '}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault()
                          setKvkkModal(true)
                        }}
                        className="text-orange-400 underline hover:text-orange-300 font-bold cursor-pointer"
                      >
                        6698 sayılı KVKK
                      </button>{' '}
                      kapsamında işlenmesini kabul ediyorum.
                    </span>
                  </label>

                  <label className="flex items-start gap-3 cursor-pointer">
                    <input type="checkbox" checked={gsbOnay} onChange={(e) => setGsbOnay(e.target.checked)} className="mt-1 w-4 h-4 rounded-sm accent-orange-500 cursor-pointer" />
                    <span className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                      Etkinlik süreçleri ve resmi bildirimler kapsamında kişisel verilerimin Gençlik ve Spor Bakanlığı (GSB) ve ilgili birimleriyle paylaşılmasına açık rıza veriyorum.
                    </span>
                  </label>
                </div>

                <input type="text" name="website_url" value={botTrap} onChange={(e) => setBotTrap(e.target.value)} tabIndex="-1" autoComplete="off" className="hidden" />

                <div className="flex justify-center pt-2">
                  <Turnstile siteKey={CONFIG.turnstileSiteKey} onSuccess={(token) => setCaptchaToken(token)} onExpire={() => setCaptchaToken('')} options={{ theme: 'dark' }} />
                </div>

                {status.message && (
                  <div
                    className={`p-4 rounded-sm border text-sm space-y-1.5 ${
                      status.type === 'success' ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300' : 'bg-rose-500/10 border-rose-500/40 text-rose-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 font-bold">
                        {status.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
                        <span>{status.title}</span>
                      </div>
                      {status.code && (
                        <span className="text-[11px] font-mono px-2 py-0.5 rounded-sm bg-black/50 border border-current/30">
                          {status.type === 'success' ? status.code : `ERR // ${status.code}`}
                        </span>
                      )}
                    </div>
                    <p className="text-xs sm:text-sm opacity-95 pl-6 leading-relaxed">{status.message}</p>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading || !kvkkOnay || !gsbOnay || !captchaToken}
                  className="w-full py-4 rounded-sm font-black uppercase tracking-wider text-black bg-orange-500 hover:bg-orange-400 disabled:bg-zinc-900 disabled:text-zinc-600 disabled:border disabled:border-zinc-800 disabled:cursor-not-allowed transition cursor-pointer text-sm sm:text-base"
                >
                  {loading ? 'KAYIT İŞLENİYOR...' : 'BAŞVURUYU TAMAMLA // GÖNDER'}
                </button>
              </form>
            </motion.div>
          )}
        </div>
      </section>

      <section id="galeri" className="py-24 px-4 border-b border-zinc-800 bg-[#0b0b0e]">
        <div className="max-w-6xl mx-auto space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-zinc-800 pb-4">
            <div className="space-y-1">
              <span className="text-xs font-mono uppercase tracking-widest text-orange-500">03 // MEDYA ARŞİVİ</span>
              <h2 className="text-2xl sm:text-3xl font-black text-white flex items-center gap-2.5 uppercase tracking-tight">
                <ImageIcon className="w-6 h-6 text-orange-500" />
                Etkinlik Fotoğraf Galerisi
              </h2>
            </div>
            <p className="text-zinc-400 text-xs font-mono">HIGH-RES DOWNLOAD // JPG</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {CONFIG.galleryPhotos.map((photo, i) => (
              <div key={photo.id} className="group bg-zinc-950 border border-zinc-800 hover:border-orange-500 rounded-sm overflow-hidden flex flex-col transition">
                <div className="aspect-4/3 overflow-hidden bg-black relative">
                  <span className="absolute top-2 left-2 z-10 bg-black/80 border border-zinc-800 px-2 py-0.5 text-[10px] font-mono text-zinc-400">
                    IMG_0{i + 1}
                  </span>
                  <img src={photo.url} alt={photo.title} className="w-full h-full object-cover group-hover:scale-105 transition duration-300 opacity-85 group-hover:opacity-100" />
                </div>
                <div className="p-3.5 flex items-center justify-between gap-2 border-t border-zinc-900">
                  <span className="text-xs font-semibold text-zinc-200 truncate">{photo.title}</span>
                  <button
                    onClick={() => savePhoto(photo.url, photo.title)}
                    className="p-2 rounded-sm bg-zinc-900 hover:bg-orange-500 text-zinc-300 hover:text-black transition cursor-pointer"
                    title="Fotoğrafı İndir"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="sss" className="py-24 px-4 border-b border-zinc-800 bg-[#08080a]">
        <div className="max-w-3xl mx-auto space-y-10">
          <div className="border-b border-zinc-800 pb-5 space-y-1.5">
            <span className="text-xs font-mono uppercase tracking-widest text-orange-500">04 // SSS & KURALLAR</span>
            <h2 className="text-2xl sm:text-3xl font-black text-white uppercase tracking-tight">Sıkça Sorulan Sorular</h2>
            <p className="text-zinc-400 text-sm">Katılım süreci, ekipman gereksinimleri ve değerlendirme kuralları.</p>
          </div>

          <div className="space-y-2.5">
            {CONFIG.faqs.map((item, idx) => {
              const isOpen = openFaq === idx
              return (
                <div key={idx} className={`bg-[#0c0c0f] border rounded-sm overflow-hidden transition ${isOpen ? 'border-orange-500' : 'border-zinc-800 hover:border-zinc-700'}`}>
                  <button type="button" onClick={() => setOpenFaq(isOpen ? -1 : idx)} className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 cursor-pointer">
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-mono text-orange-500 font-bold">0{idx + 1}</span>
                      <span className="font-semibold text-sm sm:text-base text-zinc-100">{item.question}</span>
                    </div>
                    <ChevronDown className={`w-4 h-4 text-zinc-400 shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180 text-orange-500' : ''}`} />
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.22 }}
                        className="overflow-hidden"
                      >
                        <div className="px-5 pb-5 pt-2 text-sm text-zinc-400 leading-relaxed border-t border-zinc-800/80 pl-11">{item.answer}</div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      <footer className="py-10 px-4 text-xs font-mono text-zinc-400 bg-[#050507]">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-6">
          <p>© 2026 {CONFIG.clubInfo.name} // TÜM HAKLARI SAKLIDIR.</p>
          <div className="flex flex-wrap items-center justify-center gap-6 text-zinc-300">
            {CONFIG.socials.instagram && (
              <a href={CONFIG.socials.instagram} target="_blank" rel="noopener noreferrer" className="hover:text-orange-400 flex items-center gap-1.5 transition">
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="20" height="20" x="2" y="2" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/></svg>
                INSTAGRAM
              </a>
            )}
            {CONFIG.socials.discord && (
              <a href={CONFIG.socials.discord} target="_blank" rel="noopener noreferrer" className="hover:text-orange-400 flex items-center gap-1.5 transition">
                <MessageSquare className="w-4 h-4" /> DISCORD
              </a>
            )}
            {CONFIG.socials.email && (
              <a href={`mailto:${CONFIG.socials.email}`} className="hover:text-orange-400 flex items-center gap-1.5 transition">
                <Mail className="w-4 h-4" /> İLETİŞİM
              </a>
            )}
          </div>
        </div>
      </footer>

      <AnimatePresence>
        {kvkkModal && (
          <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.2 }}
              className="bg-[#0c0c0f] border border-zinc-700 rounded-sm max-w-lg w-full p-6 space-y-5 shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
                <h3 className="text-base font-mono uppercase font-bold text-orange-500">6698 Sayılı KVKK Aydınlatma Metni</h3>
                <button onClick={() => setKvkkModal(false)} className="text-zinc-400 hover:text-white p-1 rounded-sm cursor-pointer">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="text-xs sm:text-sm text-zinc-300 space-y-4 leading-relaxed max-h-80 overflow-y-auto pr-1">
                <p>
                  <strong>Veri Sorumlusu:</strong> {CONFIG.clubInfo.name} organizasyon komitesi olarak kişisel verilerinizin güvenliğine önem veriyoruz.
                </p>
                <p>
                  <strong>İşlenen Veriler ve Amaç:</strong> Başvuru formu aracılığıyla paylaştığınız ad-soyad, öğrenci numarası, fakülte/bölüm, doğum tarihi, telefon ve e-posta bilgileriniz; yalnızca {CONFIG.eventTitle} organizasyonunun planlanması, katılımcı doğrulaması, katılım belgelerinin iletilmesi ve yasal zorunluluklar kapsamında Gençlik ve Spor Bakanlığı (GSB) ilgili birimlerine resmi bildirim yapılması amacıyla işlenmektedir.
                </p>
                <p>
                  <strong>Saklama ve Haklarınız:</strong> Verileriniz üçüncü taraflarla ticari amaçla paylaşılmaz ve etkinlik raporlama süreçleri tamamlandıktan sonra imha edilir. KVKK’nın 11. maddesi kapsamındaki haklarınız için kulüp iletişim adresimiz üzerinden bize ulaşabilirsiniz.
                </p>
              </div>
              <div className="pt-2 flex justify-end">
                <button onClick={() => setKvkkModal(false)} className="bg-orange-500 hover:bg-orange-400 text-black text-xs font-mono uppercase font-bold px-6 py-2.5 rounded-sm cursor-pointer">
                  Okudum, Kapat
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}