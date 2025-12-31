// ====================================================================
// !!! 1. TEMEL TANIMLAMALAR VE DEĞİŞKENLER (Initialization) !!!
// Hata çözümü için tüm let/const tanımları en üste alındı.
// ====================================================================
const canvas = document.getElementById('oyunTuvali');
const ctx = canvas.getContext('2d');
const mesajKutusu = document.getElementById('mesajKutusu');
const finalEkrani = document.getElementById('finalEkrani');
const finalVideo = document.getElementById('finalVideo'); 

// Dinamik boyutlandırma için sabitler
const OYUN_ORAN_GENISLIK = 0.95;
const OYUN_ORAN_YUKSEKLIK = 0.9;

// Başlangıç değerleri
let OYUN_GENISLIK = window.innerWidth * OYUN_ORAN_GENISLIK;
let OYUN_YUKSEKLIK = window.innerHeight * OYUN_ORAN_YUKSEKLIK;

// HATA VEREN DEĞİŞKENİN TANIMI
let animasyonAktif = false; 

let oyuncu = {
    x: OYUN_GENISLIK / 2,
    y: OYUN_YUKSEKLIK / 2,
    boyut: 30,
    hiz: 5,
    renk: '#8B0000' 
};

const KALP_SAYISI = 8; 
let kalpler = [];
let ucusanParcaciklar = [];
let parcacikUretmeSayaci = 0;
const URETME_SIKLIGI = 5; 
let hedefX = oyuncu.x;
let hedefY = oyuncu.y;
let animationFrameId;

// Tuval boyutunu başlangıçta ayarla
canvas.width = OYUN_GENISLIK;
canvas.height = OYUN_YUKSEKLIK;

// --- KALP SINIFI VE OLUŞTURMA ---
function Kalp(x, y, boyut = 20) {
    this.x = x;
    this.y = y;
    this.boyut = boyut;
    this.toplandi = false;
}

function kalpleriOlustur() {
    kalpler = []; 
    for (let i = 0; i < KALP_SAYISI; i++) {
        let x = Math.random() * (OYUN_GENISLIK - 60) + 30;
        let y = Math.random() * (OYUN_YUKSEKLIK - 60) + 30;
        kalpler.push(new Kalp(x, y));
    }
}

// ====================================================================
// !!! 2. DİNAMİK BOYUTLANDIRMA VE AYARLAR !!!
// ====================================================================

function ayarlariGuncelle() {
    // Mobil cihazlarda boyutları yeniden hesapla
    OYUN_GENISLIK = window.innerWidth * OYUN_ORAN_GENISLIK;
    OYUN_YUKSEKLIK = window.innerHeight * OYUN_ORAN_YUKSEKLIK;
    
    if (!animasyonAktif) {
        canvas.width = OYUN_GENISLIK;
        canvas.height = OYUN_YUKSEKLIK;
        
        oyuncu.x = canvas.width / 2;
        oyuncu.y = canvas.height / 2;
        hedefX = oyuncu.x;
        hedefY = oyuncu.y;
        
        kalpleriOlustur();
    } else {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    }
}
window.addEventListener('resize', ayarlariGuncelle);
window.addEventListener('orientationchange', ayarlariGuncelle);

// --- ÇİZİM VE HAREKET FONKSİYONLARI ---

function oyuncuyuCiz() {
    ctx.fillStyle = oyuncu.renk;
    ctx.beginPath();
    ctx.arc(oyuncu.x, oyuncu.y, oyuncu.boyut / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.closePath();
}

function kalbiCiz(kalp) {
    if (kalp.toplandi) return;
    
    ctx.font = `${kalp.boyut * 1.5}px Arial`; 
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('💖', kalp.x, kalp.y); 
}

function tumKalpleriCiz() {
    kalpler.forEach(kalbiCiz);
}

// HAREKET MANTIĞI (Mobil için optimize edildi)
canvas.addEventListener('mousedown', setHedef);
canvas.addEventListener('touchstart', setHedef, { passive: false });
canvas.addEventListener('touchmove', setHedef, { passive: false }); 

function setHedef(e) {
    e.preventDefault(); 
    let rect = canvas.getBoundingClientRect();
    let x, y;

    if (e.touches && e.touches.length > 0) {
        x = e.touches[0].clientX - rect.left;
        y = e.touches[0].clientY - rect.top;
    } else {
        x = e.clientX - rect.left;
        y = e.clientY - rect.top;
    }
    
    hedefX = Math.min(Math.max(x, oyuncu.boyut/2), canvas.width - oyuncu.boyut/2);
    hedefY = Math.min(Math.max(y, oyuncu.boyut/2), canvas.height - oyuncu.boyut/2);
}

function oyuncuyuHareketEttir() {
    let dx = hedefX - oyuncu.x;
    let dy = hedefY - oyuncu.y;
    let mesafe = Math.sqrt(dx * dx + dy * dy);

    if (mesafe > oyuncu.hiz) {
        oyuncu.x += (dx / mesafe) * oyuncu.hiz;
        oyuncu.y += (dy / mesafe) * oyuncu.hiz;
    } else {
        oyuncu.x = hedefX;
        oyuncu.y = hedefY;
    }
}

function carpismaKontrolu() {
    let toplananKalpSayisi = 0;
    
    kalpler.forEach(kalp => {
        if (kalp.toplandi) {
            toplananKalpSayisi++;
            return;
        }

        let dx = oyuncu.x - kalp.x;
        let dy = oyuncu.y - kalp.y;
        let mesafe = Math.sqrt(dx * dx + dy * dy);
        
        if (mesafe < oyuncu.boyut / 2 + kalp.boyut * 1.0) { 
            kalp.toplandi = true;
            toplananKalpSayisi++;
        }
    });
    
    if (toplananKalpSayisi === KALP_SAYISI) {
        mesajKutusu.classList.remove('sakli');
    }
}

// --- BUTON İŞLEMLERİ VE SÜREKLİ ANİMASYON ---

function tekrarOyna() {
    finalVideo.pause();
    finalVideo.currentTime = 0;
    
    mesajKutusu.classList.add('sakli');
    finalEkrani.classList.add('sakli');
    finalEkrani.style.display = 'none'; 

    canvas.classList.remove('tam-ekran-animasyon');
    
    ayarlariGuncelle(); 

    ucusanParcaciklar = []; 
    animasyonAktif = false;
    parcacikUretmeSayaci = 0; 
    
    oyuncu.x = canvas.width / 2;
    oyuncu.y = canvas.height / 2;
    hedefX = oyuncu.x;
    hedefY = oyuncu.y;
}


function bitirOyunu() {
    mesajKutusu.classList.add('sakli');
    
    finalEkrani.classList.remove('sakli');
    finalEkrani.style.display = 'flex'; 

    canvas.classList.add('tam-ekran-animasyon');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    animasyonAktif = true; 
    kalpler = []; 

    finalVideo.play().catch(error => {
        console.log("Video otomatik oynatılamadı. Lütfen oynat düğmesine basınız.");
    });
}


function surekliParcacikUret() {
    parcacikUretmeSayaci++;
    if (parcacikUretmeSayaci % URETME_SIKLIGI !== 0) {
        return;
    }
    
    const tip = Math.random() < 0.5 ? 'fiyonk' : 'kalp';
    const x = Math.random() * canvas.width;
    const y = -20; 
    
    ucusanParcaciklar.push({
        tip: tip,
        x: x,
        y: y,
        boyut: 25 + Math.random() * 15, 
        hizX: (Math.random() - 0.5) * 1, 
        hizY: (Math.random() * 1 + 0.5),
        omur: 400 
    });
}


function ucusanParcaciklariCiz() {
    const MAX_OMUR = 400; 
    
    for (let i = ucusanParcaciklar.length - 1; i >= 0; i--) {
        let parcacik = ucusanParcaciklar[i];
        
        parcacik.x += parcacik.hizX;
        parcacik.y += parcacik.hizY;
        parcacik.hizY += 0.05; 

        ctx.globalAlpha = parcacik.omur / MAX_OMUR; 
        
        ctx.font = `${parcacik.boyut}px Arial`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        if (parcacik.tip === 'kalp') {
            ctx.fillText('💖', parcacik.x, parcacik.y);
        } else if (parcacik.tip === 'fiyonk') {
            ctx.fillText('🎀', parcacik.x, parcacik.y);
        }
        
        parcacik.omur--;
        
        if (parcacik.omur <= 0 || parcacik.y > canvas.height + parcacik.boyut) {
            ucusanParcaciklar.splice(i, 1);
        }
    }
    ctx.globalAlpha = 1; 
}

// --- OYUN DÖNGÜSÜ ---

function guncelle() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    if (!animasyonAktif) {
        oyuncuyuHareketEttir();
        carpismaKontrolu();

        tumKalpleriCiz();
        oyuncuyuCiz();
        
        ctx.fillStyle = 'black';
        ctx.font = '16px sans-serif';
        const kalanKalp = KALP_SAYISI - kalpler.filter(k => k.toplandi).length;
        ctx.fillText(`Kalan Kalp: ${kalanKalp}`, 10, 20);
    } else {
        surekliParcacikUret(); 
        ucusanParcaciklariCiz(); 
    }

    animationFrameId = requestAnimationFrame(guncelle);
}

// ====================================================================
// !!! 3. BAŞLATMA !!!
// ====================================================================

ayarlariGuncelle(); // Hata çözüldü: Artık tüm değişkenler tanımlı olduğu için güvenle çağrılabilir
kalpleriOlustur();
guncelle();