import { supabase } from './config.js';

const configError = document.getElementById('config-error');
const message = document.getElementById('page-message');
const panel = document.getElementById('disposition-panel');
const logList = document.getElementById('disposition-logs');
const code = new URLSearchParams(window.location.search).get('kode') || '';
let suratId = null;

function showMessage(text, kind = 'danger') {
    message.textContent = text;
    message.className = `alert alert-${kind}`;
    message.classList.remove('d-none');
}

function addField(parent, value) {
    const node = document.createElement('span');
    node.textContent = value ?? '';
    parent.append(node);
}

async function loadLogs() {
    const { data, error } = await supabase
        .from('log_disposisi')
        .select('unit_tujuan,status_publik,catatan_internal,waktu')
        .eq('surat_id', suratId)
        .order('waktu', { ascending: false });

    if (error) {
        showMessage(`Gagal memuat riwayat disposisi: ${error.message}`);
        return;
    }

    logList.replaceChildren();
    for (const log of data) {
        const item = document.createElement('li');
        item.className = 'list-group-item';
        const time = document.createElement('small');
        time.className = 'text-muted';
        time.textContent = new Date(log.waktu).toLocaleString('id-ID');
        const unit = document.createElement('strong');
        unit.textContent = log.unit_tujuan;
        const status = document.createElement('p');
        status.className = 'mb-1';
        status.textContent = log.status_publik;
        item.append(time, document.createElement('br'), unit, status);
        if (log.catatan_internal) {
            const note = document.createElement('small');
            note.className = 'text-danger';
            note.textContent = `Catatan internal: ${log.catatan_internal}`;
            item.append(note);
        }
        logList.append(item);
    }
}

async function initialise() {
    if (!supabase) {
        configError.classList.remove('d-none');
        return;
    }
    if (!code) {
        showMessage('Kode tracking tidak ditemukan pada URL.');
        return;
    }

    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
    if (sessionError) {
        showMessage(`Gagal memeriksa sesi login: ${sessionError.message}`);
        return;
    }
    if (!sessionData.session) {
        const loginUrl = new URL('index.html', window.location.href);
        loginUrl.searchParams.set('next', 'disposisi');
        loginUrl.searchParams.set('kode', code);
        window.location.replace(loginUrl);
        return;
    }

    document.getElementById('logout-button').classList.remove('d-none');
    document.getElementById('logout-button').addEventListener('click', async () => {
        const { error } = await supabase.auth.signOut();
        if (error) {
            showMessage(`Logout gagal: ${error.message}`);
            return;
        }
        window.location.replace('index.html');
    });

    const { data: surat, error } = await supabase
        .from('surat')
        .select('id,kode_tracking,nomor_surat,pengirim,perihal')
        .eq('kode_tracking', code)
        .maybeSingle();

    if (error) {
        showMessage(`Gagal memuat surat: ${error.message}`);
        return;
    }
    if (!surat) {
        showMessage('Surat dengan kode tracking tersebut tidak ditemukan.');
        return;
    }

    suratId = surat.id;
    addField(document.getElementById('letter-code'), surat.kode_tracking);
    addField(document.getElementById('letter-number'), surat.nomor_surat);
    addField(document.getElementById('letter-sender'), surat.pengirim);
    addField(document.getElementById('letter-subject'), surat.perihal);
    panel.classList.remove('d-none');
    await loadLogs();
}

if (supabase) {
    document.getElementById('disposition-form').addEventListener('submit', async (event) => {
        event.preventDefault();
        const formElement = event.currentTarget;
        const formData = new FormData(formElement);
        const button = document.getElementById('save-disposition');
        button.disabled = true;
        const { error } = await supabase.from('log_disposisi').insert({
            surat_id: suratId,
            unit_tujuan: formData.get('unit_tujuan'),
            status_publik: formData.get('status_publik').trim(),
            catatan_internal: formData.get('catatan_internal').trim() || null
        });
        button.disabled = false;
        if (error) {
            showMessage(`Disposisi gagal disimpan: ${error.message}`);
            return;
        }
        formElement.reset();
        showMessage('Disposisi berhasil ditambahkan.', 'success');
        await loadLogs();
    });
}

initialise();
