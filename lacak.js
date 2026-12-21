import { supabase } from './config.js';

const form = document.getElementById('tracking-form');
const codeInput = document.getElementById('tracking-code');
const message = document.getElementById('tracking-message');
const result = document.getElementById('tracking-result');
const historyList = document.getElementById('tracking-history');

function showMessage(text, kind = 'danger') {
    message.textContent = text;
    message.className = `alert alert-${kind}`;
    message.classList.remove('d-none');
}

function setText(id, value) {
    document.getElementById(id).textContent = value ?? '';
}

async function loadTracking(code) {
    result.classList.add('d-none');
    historyList.replaceChildren();
    message.classList.add('d-none');

    const { data, error } = await supabase.rpc('get_public_tracking', { p_kode: code });
    if (error) {
        showMessage(`Gagal mengambil status surat: ${error.message}`);
        return;
    }
    if (!data || data.length === 0) {
        showMessage('Kode surat tidak ditemukan. Periksa kembali tanda terima Anda.');
        return;
    }

    const letter = data[0];
    setText('letter-number', letter.nomor_surat);
    setText('letter-sender', letter.pengirim);
    setText('letter-subject', letter.perihal);
    setText('letter-code', letter.kode_tracking);

    const replyNotice = document.getElementById('reply-notice');
    if (letter.nomor_surat_balasan) {
        setText('reply-number', letter.nomor_surat_balasan);
        replyNotice.classList.remove('d-none');
    } else {
        replyNotice.classList.add('d-none');
    }

    for (const log of data) {
        if (!log.status_publik) continue;
        const item = document.createElement('li');
        item.className = 'list-group-item';
        const time = document.createElement('small');
        time.className = 'text-muted';
        time.textContent = log.waktu ? new Date(log.waktu).toLocaleString('id-ID') : '';
        const unit = document.createElement('strong');
        unit.textContent = log.unit_tujuan ?? '';
        const status = document.createElement('div');
        status.textContent = log.status_publik;
        item.append(time, document.createElement('br'), unit, document.createElement('br'), status);
        historyList.append(item);
    }

    result.classList.remove('d-none');
}

if (!supabase) {
    document.getElementById('config-error').classList.remove('d-none');
    form.classList.add('d-none');
} else {
    form.addEventListener('submit', (event) => {
        event.preventDefault();
        const code = codeInput.value.trim();
        const url = new URL(window.location.href);
        url.searchParams.set('kode', code);
        window.history.replaceState({}, '', url);
        loadTracking(code);
    });

    const code = new URLSearchParams(window.location.search).get('kode') || '';
    codeInput.value = code;
    if (code) loadTracking(code);
}
