import { supabase } from './config.js';

const configError = document.getElementById('config-error');
const message = document.getElementById('page-message');
const code = new URLSearchParams(window.location.search).get('kode') || '';

function showMessage(text, kind = 'danger') {
    message.textContent = text;
    message.className = `alert alert-${kind}`;
    message.classList.remove('d-none');
}

async function initialise() {
    if (!supabase) {
        configError.classList.remove('d-none');
        return;
    }

    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
    if (sessionError) {
        showMessage(`Gagal memeriksa sesi login: ${sessionError.message}`);
        return;
    }
    if (!sessionData.session) {
        const loginUrl = new URL('index.html', window.location.href);
        loginUrl.searchParams.set('next', 'cetak-qr');
        loginUrl.searchParams.set('kode', code);
        window.location.replace(loginUrl);
        return;
    }
    if (!code) {
        showMessage('Kode tracking tidak ditemukan pada URL.');
        return;
    }

    const { data: surat, error } = await supabase
        .from('surat')
        .select('kode_tracking,nomor_surat')
        .eq('kode_tracking', code)
        .maybeSingle();

    if (error) {
        showMessage(`Gagal memuat data surat: ${error.message}`);
        return;
    }
    if (!surat) {
        showMessage('Surat tidak ditemukan.');
        return;
    }

    document.getElementById('letter-number').textContent = surat.nomor_surat;
    document.getElementById('letter-code').textContent = surat.kode_tracking;
    const trackingUrl = window.location.origin + '/lacak.html?kode=' + encodeURIComponent(surat.kode_tracking);
    const qr = document.getElementById('qr-code');
    if (typeof window.QRCode !== 'function' || typeof window.JsBarcode !== 'function') {
        showMessage('Library QR Code atau Barcode gagal dimuat dari CDN.');
        return;
    }
    new window.QRCode(qr, {
        text: trackingUrl,
        width: 180,
        height: 180,
        correctLevel: window.QRCode.CorrectLevel.H
    });
    document.getElementById('public-url').textContent = trackingUrl;
    window.JsBarcode('#barcode', surat.kode_tracking, {
        format: 'CODE128',
        width: 2,
        height: 55,
        displayValue: true,
        fontSize: 14,
        margin: 2
    });
    document.getElementById('print-sheet').classList.remove('d-none');
}

initialise();
