import { supabase } from './config.js';

const configError = document.getElementById('config-error');
const message = document.getElementById('page-message');
const loginPanel = document.getElementById('login-panel');
const appPanel = document.getElementById('app-panel');
const logoutButton = document.getElementById('logout-button');
const rows = document.getElementById('letter-rows');

function showMessage(text, kind = 'danger') {
    message.textContent = text;
    message.className = `alert alert-${kind}`;
    message.classList.remove('d-none');
}

function clearMessage() {
    message.textContent = '';
    message.classList.add('d-none');
}

function publicTrackingUrl(code) {
    return window.location.origin + '/lacak.html?kode=' + encodeURIComponent(code);
}

function trackingCode() {
    const date = new Date().toISOString().slice(0, 10).replaceAll('-', '');
    const bytes = crypto.getRandomValues(new Uint8Array(8));
    const token = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('').toUpperCase();
    return `SRT-${date}-${token}`;
}

function redirectAfterLogin() {
    const params = new URLSearchParams(window.location.search);
    const next = params.get('next');
    if (next === 'disposisi' || next === 'cetak-qr') {
        const code = params.get('kode') || '';
        window.location.replace(`${next}.html?kode=${encodeURIComponent(code)}`);
        return true;
    }
    return false;
}

function showAuthenticatedApp() {
    if (redirectAfterLogin()) return;
    clearMessage();
    loginPanel.classList.add('d-none');
    appPanel.classList.remove('d-none');
    logoutButton.classList.remove('d-none');
    loadLetters();
}

function showLogin() {
    appPanel.classList.add('d-none');
    logoutButton.classList.add('d-none');
    loginPanel.classList.remove('d-none');
}

function setCell(row, value) {
    const cell = document.createElement('td');
    cell.textContent = value ?? '';
    row.append(cell);
    return cell;
}

async function loadLetters() {
    const { data, error } = await supabase
        .from('surat')
        .select('id,kode_tracking,nomor_surat,pengirim,perihal,tanggal_masuk')
        .order('tanggal_masuk', { ascending: false });

    if (error) {
        showMessage(`Gagal memuat daftar surat: ${error.message}`);
        return;
    }

    rows.replaceChildren();
    for (const letter of data) {
        const row = document.createElement('tr');
        setCell(row, letter.kode_tracking);
        setCell(row, letter.nomor_surat);
        setCell(row, letter.pengirim);
        setCell(row, letter.perihal);

        const actions = document.createElement('td');
        const trackLink = document.createElement('a');
        trackLink.className = 'btn btn-sm btn-info text-white me-1 mb-1';
        trackLink.href = publicTrackingUrl(letter.kode_tracking);
        trackLink.target = '_blank';
        trackLink.rel = 'noopener';
        trackLink.textContent = 'Halaman Publik';

        const dispositionLink = document.createElement('a');
        dispositionLink.className = 'btn btn-sm btn-warning me-1 mb-1';
        dispositionLink.href = `disposisi.html?kode=${encodeURIComponent(letter.kode_tracking)}`;
        dispositionLink.textContent = 'Disposisi';

        const printLink = document.createElement('a');
        printLink.className = 'btn btn-sm btn-outline-primary mb-1';
        printLink.href = `cetak-qr.html?kode=${encodeURIComponent(letter.kode_tracking)}`;
        printLink.target = '_blank';
        printLink.rel = 'noopener';
        printLink.textContent = 'Cetak QR';

        actions.append(trackLink, dispositionLink, printLink);
        row.append(actions);
        rows.append(row);
    }
}

function showReceipt(letter) {
    document.getElementById('receipt-sender').textContent = letter.pengirim;
    document.getElementById('receipt-code').textContent = letter.kode_tracking;
    document.getElementById('receipt-number').textContent = letter.nomor_surat;
    document.getElementById('receipt-subject').textContent = letter.perihal;

    const url = publicTrackingUrl(letter.kode_tracking);
    const link = document.getElementById('receipt-link');
    link.href = url;
    link.textContent = url;

    const qr = document.getElementById('receipt-qr');
    qr.replaceChildren();
    const barcode = document.getElementById('receipt-barcode');
    barcode.replaceChildren();
    if (typeof window.QRCode !== 'function' || typeof window.JsBarcode !== 'function') {
        showMessage('Library QR Code atau Barcode gagal dimuat dari CDN.');
    } else {
        new window.QRCode(qr, {
            text: url,
            width: 110,
            height: 110,
            correctLevel: window.QRCode.CorrectLevel.H
        });
        window.JsBarcode(barcode, letter.kode_tracking, {
            format: 'CODE128',
            width: 1.6,
            height: 45,
            displayValue: true,
            fontSize: 12,
            margin: 2
        });
    }

    document.getElementById('receipt').classList.remove('d-none');
    document.getElementById('receipt').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

if (!supabase) {
    configError.classList.remove('d-none');
} else {
    document.getElementById('login-form').addEventListener('submit', async (event) => {
        event.preventDefault();
        clearMessage();
        const form = new FormData(event.currentTarget);
        const button = document.getElementById('login-button');
        button.disabled = true;
        const { error } = await supabase.auth.signInWithPassword({
            email: form.get('email'),
            password: form.get('password')
        });
        button.disabled = false;
        if (error) {
            showMessage(`Login gagal: ${error.message}`);
            return;
        }
        showAuthenticatedApp();
    });

    document.getElementById('letter-form').addEventListener('submit', async (event) => {
        event.preventDefault();
        clearMessage();
        const formElement = event.currentTarget;
        const form = new FormData(formElement);
        const button = document.getElementById('save-letter');
        button.disabled = true;
        const { data, error } = await supabase
            .from('surat')
            .insert({
                kode_tracking: trackingCode(),
                nomor_surat: form.get('nomor_surat').trim(),
                pengirim: form.get('pengirim').trim(),
                perihal: form.get('perihal').trim()
            })
            .select('id,kode_tracking,nomor_surat,pengirim,perihal,tanggal_masuk')
            .single();
        button.disabled = false;

        if (error) {
            showMessage(`Surat gagal disimpan: ${error.message}`);
            return;
        }
        formElement.reset();
        showReceipt(data);
        await loadLetters();
    });

    logoutButton.addEventListener('click', async () => {
        const { error } = await supabase.auth.signOut();
        if (error) {
            showMessage(`Logout gagal: ${error.message}`);
            return;
        }
        showLogin();
    });

    const { data, error } = await supabase.auth.getSession();
    if (error) {
        showMessage(`Gagal memeriksa sesi login: ${error.message}`);
        showLogin();
    } else if (data.session) {
        showAuthenticatedApp();
    } else {
        showLogin();
    }
}
