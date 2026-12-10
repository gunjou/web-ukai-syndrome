import { useState } from "react";
import ReactSelect from "react-select";
import { FiEdit2, FiTrash2, FiPlus, FiDownload, FiEye, FiPrinter, FiMoreHorizontal } from "react-icons/fi";
import Header from "../../components/admin/Header";
import {
  Button, IconButton, Field, Input, Textarea, Select, SearchInput, FilterSelect, SegmentedControl, Checkbox, Radio, Switch, FileInput, reactSelectStyles,
  Badge, paketTone, Alert, Spinner, Skeleton,
  PageHero, PageSheet, Card, CardHeader, Toolbar, Tabs, StatCard,
  DataTable, Modal, ConfirmDialog, DropdownMenu,
} from "../../components/ui";

// Katalog komponen UI admin (hanya tampilan, data contoh). Rujukan wajib sebelum menata ulang halaman.
const SWATCHES = [
  ["brand", "#a11d1d"], ["brand-dark", "#531d1d"], ["brand-100", "#f9dede"], ["brand-50", "#fdf3f3"],
  ["accent", "#eab308"], ["accent-hover", "#facc15"], ["accent-dark", "#a16207"], ["accent-50", "#fefbe8"],
  ["ink / fg", "#1f1a1a"], ["fg-muted", "#5f5755"], ["fg-subtle", "#736b68"], ["line", "#e9e6e3"], ["surface", "#f7f6f5"],
  ["success", "#16a34a"], ["info", "#2673c0"], ["danger", "#d02a3a"], ["warning", "#c9690c"],
];
const ROWS = [
  ["Contoh Peserta A", "a@contoh.id", "Private", "Dislokasi"],
  ["Contoh Peserta B", "b@contoh.id", "Diamond", "Denasone"],
  ["Contoh Peserta C", "c@contoh.id", "Premium", "Alzheimer"],
  ["Contoh Peserta D", "d@contoh.id", "Gold", "Ikterus"],
];

function Section({ id, title, note, children }) {
  return (
    <Card>
      <CardHeader title={title} description={note} actions={<code className="text-xs text-fg-subtle">#{id}</code>} />
      <div id={id} className="space-y-5 p-5">{children}</div>
    </Card>
  );
}
const Row = ({ children }) => <div className="flex flex-wrap items-center gap-3">{children}</div>;

export default function KomponenUI() {
  const [tab, setTab] = useState("aktif");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [sw, setSw] = useState(true);
  const [modal, setModal] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [q, setQ] = useState("dislokasi");
  const [fb, setFb] = useState("");
  const [seg, setSeg] = useState("semua");

  return (
    <div className="user relative min-h-screen bg-brand px-4">
      <Header />
      <PageHero
        crumb="Sistem desain"
        title="Komponen UI"
        meta="Satu standar tampilan untuk semua halaman admin · import dari src/components/ui"
        actions={<Button icon={<FiPlus />}>Aksi utama</Button>}
      />
      <PageSheet>
        <Section id="warna" title="Warna" note="Token Tailwind (sama dengan v2-landing). Jangan pakai hex lepas.">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
            {SWATCHES.map(([n, h]) => (
              <div key={n} className="overflow-hidden rounded-xl border border-line">
                <div className="h-12" style={{ background: h }} />
                <div className="px-2.5 py-1.5 text-xs"><b className="block text-fg">{n}</b><span className="text-fg-subtle">{h}</span></div>
              </div>
            ))}
          </div>
        </Section>

        <Section id="tipografi" title="Tipografi" note="Plus Jakarta Sans. Angka di tabel: tabular-nums.">
          <div className="space-y-1">
            <p className="text-[28px] font-bold tracking-tight">Judul halaman 28/bold</p>
            <p className="text-base font-bold">Judul kartu / modal 16/bold</p>
            <p className="text-sm">Isi 14/regular — teks utama tabel & form</p>
            <p className="text-[13px] text-fg-muted">Sekunder 13 — keterangan, meta</p>
            <p className="text-[11.5px] font-semibold uppercase tracking-wide text-fg-muted">Label kolom 11.5/caps</p>
          </div>
        </Section>

        <Section id="tombol" title="Tombol" note="Satu primary per area. Danger hanya untuk aksi merusak. Ikon tanpa teks wajib punya label.">
          <Row>
            <Button>Primary</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="brand">Brand</Button>
            <Button variant="danger">Danger</Button>
            <Button loading>Menyimpan</Button>
            <Button disabled>Nonaktif</Button>
          </Row>
          <Row>
            <Button size="sm" icon={<FiPlus />}>Tambah</Button>
            <Button size="sm" variant="secondary" icon={<FiDownload />}>Export</Button>
            <IconButton label="Lihat"><FiEye /></IconButton>
            <IconButton label="Edit"><FiEdit2 /></IconButton>
            <IconButton label="Hapus" tone="danger"><FiTrash2 /></IconButton>
            <DropdownMenu
              trigger={<Button size="sm" variant="secondary" icon={<FiMoreHorizontal />}>Lainnya</Button>}
              items={[
                { label: "Export Excel", icon: <FiDownload /> },
                { label: "Cetak", icon: <FiPrinter /> },
                { label: "Hapus terpilih", icon: <FiTrash2 />, tone: "danger" },
              ]}
            />
          </Row>
        </Section>

        <Section id="form" title="Form" note="Label di atas, bantuan/error di bawah field. Tinggi kontrol 40px.">
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Nama" required htmlFor="k-nama"><Input id="k-nama" placeholder="Nama lengkap" /></Field>
            <Field label="Email" error="Format email tidak valid" htmlFor="k-email"><Input id="k-email" invalid defaultValue="contoh@" /></Field>
            <Field label="Batch" hint="Pilih angkatan peserta" htmlFor="k-batch">
              <Select id="k-batch" defaultValue=""><option value="">Semua Batch</option><option>Angkatan 12</option></Select>
            </Field>
            <Field label="Kelas (react-select)">
              <ReactSelect styles={reactSelectStyles} isMulti placeholder="Pilih kelas…" options={[{ value: 1, label: "Dislokasi" }, { value: 2, label: "Alzheimer" }]} />
            </Field>
            <Field label="Tanggal" htmlFor="k-tgl"><Input id="k-tgl" type="date" /></Field>
            <Field label="Jam" htmlFor="k-jam"><Input id="k-jam" type="time" /></Field>
            <Field label="Password" hint="Default: 123456" htmlFor="k-pw"><Input id="k-pw" disabled defaultValue="123456" /></Field>
            <Field label="Upload file" hint="CSV / XLSX, maks 5 MB"><FileInput /></Field>
            <Field label="Catatan" className="md:col-span-2" htmlFor="k-cat"><Textarea id="k-cat" placeholder="Tulis catatan…" /></Field>
          </div>
          <Row>
            <Checkbox label="Kirim email" defaultChecked />
            <Radio name="k-r" label="Online" defaultChecked />
            <Radio name="k-r" label="Offline" />
            <Switch checked={sw} onChange={setSw} label="Aktif" />
          </Row>
        </Section>

        <Section id="filter" title="Search, filter & tab" note="Urutan toolbar: Search → Filter → (kanan) Reset/aksi. Tabs = pindah bagian; SegmentedControl = filter 2–4 opsi. Cari (ikon + hapus), filter pil berlabel (tersorot saat aktif), kontrol segmen untuk 2–4 pilihan. Mobile: cari & filter selebar layar.">
          <div className="flex flex-wrap items-center gap-2.5">
            <SearchInput value={q} onChange={(e) => setQ(e.target.value)} onClear={() => setQ("")} placeholder="Cari…" className="w-full sm:w-72" />
            <FilterSelect label="Batch" value={fb} onChange={(e) => setFb(e.target.value)} className="w-full sm:w-auto">
              <option value="">Semua</option><option value="12">Angkatan 12</option>
            </FilterSelect>
            <SegmentedControl label="Status" value={seg} onChange={setSeg} options={[{ value: "semua", label: "Semua" }, { value: "alumni", label: "Alumni" }, { value: "publik", label: "Publik" }]} />
          </div>
        </Section>

        <Section id="status" title="Badge, alert & status" note="Warna status hanya untuk makna. Paket peserta: paketTone().">
          <Row>
            {["neutral", "brand", "accent", "success", "info", "warning", "danger"].map((t) => <Badge key={t} tone={t}>{t}</Badge>)}
          </Row>
          <Row>
            {["Private", "Diamond", "Premium", "Gold"].map((p) => <Badge key={p} tone={paketTone(p)}>{p}</Badge>)}
          </Row>
          <div className="grid gap-3 md:grid-cols-2">
            <Alert tone="info" title="Info">Jadwal akan dikirim ke mentor.</Alert>
            <Alert tone="success" title="Berhasil">Data peserta tersimpan.</Alert>
            <Alert tone="warning" title="Perhatian">3 peserta belum punya kelompok.</Alert>
            <Alert tone="danger" title="Gagal menyimpan">Email sudah terdaftar.</Alert>
          </div>
          <Row><Spinner className="text-accent" /> <Skeleton className="h-4 w-40" /> <Skeleton className="h-4 w-24" /></Row>
        </Section>

        <Section id="tabel" title="Tabel standar (DataTable)" note="Kerangka wajib: Card → Tabs (opsional) → Toolbar → DataTable. Aturan kolom: docs/UI-STANDARD.md §5.">
          <Card className="flex h-[440px] flex-col shadow-none">
            <Tabs value={tab} onChange={setTab} tabs={[{ value: "aktif", label: "Aktif", count: 4558 }, { value: "arsip", label: "Arsip", count: 12 }]} />
            <Toolbar actions={(q || fb) && <Button size="sm" variant="ghost" onClick={() => { setQ(""); setFb(""); }}>Reset filter</Button>}>
              <SearchInput value={q} onChange={(e) => setQ(e.target.value)} onClear={() => setQ("")} placeholder="Cari nama, email, kelas…" className="w-full sm:w-72" />
              <FilterSelect label="Batch" value={fb} onChange={(e) => setFb(e.target.value)} className="w-full sm:w-auto">
                <option value="">Semua</option><option value="12">Angkatan 12</option>
              </FilterSelect>
            </Toolbar>
            <DataTable
              rows={[...ROWS, ...ROWS, ...ROWS].map(([nama, email, paket, kelas], i) => ({ id: i, nama, email, paket, kelas }))}
              rowKey={(r) => r.id}
              sort={{ key: "nama", direction: "asc" }}
              onSort={() => {}}
              minWidth={720}
              columns={[
                { key: "no", header: "No", numeric: true, muted: true, render: (_, i) => i + 1 },
                { key: "nama", header: "Nama", sortable: true, nowrap: true, className: "font-semibold" },
                { key: "email", header: "Email", sortable: true, muted: true },
                { key: "paket", header: "Paket", render: (r) => <Badge tone={paketTone(r.paket)}>{r.paket}</Badge> },
                { key: "kelas", header: "Kelas" },
                {
                  key: "aksi", header: "Aksi", align: "right",
                  render: (r) => (
                    <div className="inline-flex gap-1.5">
                      <IconButton label={`Edit ${r.nama}`}><FiEdit2 /></IconButton>
                      <IconButton label={`Hapus ${r.nama}`} tone="danger" onClick={() => setConfirm(true)}><FiTrash2 /></IconButton>
                    </div>
                  ),
                },
              ]}
              pagination={{ page, totalPages: 228, total: 4558, limit, onPageChange: setPage, onLimitChange: setLimit, unit: "peserta" }}
            />
          </Card>
          <div className="grid gap-4 md:grid-cols-3">
            <Card className="shadow-none"><DataTable loading columns={[]} rows={[]} /></Card>
            <Card className="shadow-none"><DataTable error="Gagal mengambil data peserta." columns={[]} rows={[]} /></Card>
            <Card className="shadow-none"><DataTable columns={[]} rows={[]} empty={{ title: "Belum ada peserta", description: "Tambahkan peserta atau ubah filter." }} /></Card>
          </div>
        </Section>

        <Section id="kartu" title="Kartu ringkasan" note="Untuk beranda & laporan.">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Total peserta" value="4.558" hint="12 batch" />
            <StatCard label="Mentor aktif" value="230" />
            <StatCard label="Jadwal minggu ini" value="86" hint="+12 dari minggu lalu" />
            <StatCard label="Absen tertunda" value="7" />
          </div>
        </Section>

        <Section id="modal" title="Modal & konfirmasi" note="Satu kerangka untuk semua form tambah/edit. Hapus selalu lewat ConfirmDialog.">
          <Row>
            <Button variant="secondary" onClick={() => setModal(true)}>Buka modal form</Button>
            <Button variant="danger" onClick={() => setConfirm(true)}>Buka konfirmasi hapus</Button>
          </Row>
        </Section>
      </PageSheet>

      <Modal
        open={modal}
        onClose={() => setModal(false)}
        title="Tambah Peserta"
        description="Data akun & kelas peserta"
        footer={<><Button variant="secondary" onClick={() => setModal(false)}>Batal</Button><Button onClick={() => setModal(false)}>Simpan</Button></>}
      >
        <div className="space-y-4">
          <Field label="Nama" required><Input placeholder="Nama lengkap" /></Field>
          <Field label="Email" required><Input type="email" placeholder="nama@email.com" /></Field>
          <Field label="Batch"><Select><option>Angkatan 12</option></Select></Field>
        </div>
      </Modal>
      <ConfirmDialog
        open={confirm}
        onClose={() => setConfirm(false)}
        onConfirm={() => setConfirm(false)}
        title="Hapus peserta?"
        message="Data peserta dan riwayat absennya akan dihapus permanen. Tindakan ini tidak bisa dibatalkan."
        confirmLabel="Hapus"
      />
    </div>
  );
}
