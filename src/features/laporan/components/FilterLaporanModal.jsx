import React, { useEffect, useState } from "react";
import { FiCheck, FiFilter } from "react-icons/fi";
import { DateRangePicker,
  Modal,
  Button,
  Field,
  Input,
  SearchInput,
  SegmentedControl,
} from "../../../components/ui";

const cn = (...c) => c.filter(Boolean).join(" ");

export default function FilterLaporanModal({
  open,
  setOpen,
  listTryout,
  filters,
  onApply,
  onReset,
}) {
  const [cariTryout, setCariTryout] = useState("");
  // Draf: perubahan baru berlaku saat "Terapkan"; tutup = batal.
  const [draft, setDraft] = useState(filters);
  useEffect(() => {
    if (open) setDraft(filters);
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!open) return null;

  const set = (key) => (e) => setDraft({ ...draft, [key]: e.target.value });

  const toggleTryout = (id) => {
    setDraft({
      ...draft,
      // hanya boleh satu; klik lagi = batal pilih
      selectedTryouts: draft.selectedTryouts[0] === id ? [] : [id],
    });
  };

  const tryoutTampil = listTryout.filter((t) =>
    (t.judul || "").toLowerCase().includes(cariTryout.toLowerCase()),
  );

  return (
    <Modal
      open={open}
      onClose={() => setOpen(false)}
      size="lg"
      icon={<FiFilter />}
      eyebrow="Laporan tryout"
      title="Filter Lanjutan"
      description="Saring hasil tryout berdasarkan status, nilai, tanggal, dan tryout."
      footer={
        <>
          <Button
            variant="secondary"
            onClick={() => {
              onReset();
              setOpen(false);
            }}
          >
            Reset
          </Button>
          <Button
            onClick={() => {
              onApply(draft);
              setOpen(false);
            }}
          >
            Terapkan Filter
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Status pengerjaan" className="sm:col-span-2">
            <SegmentedControl
              label="Status pengerjaan"
              value={draft.statusPengerjaan}
              onChange={(v) => setDraft({ ...draft, statusPengerjaan: v })}
              options={[
                { value: "", label: "Semua" },
                { value: "submitted", label: "Submitted" },
                { value: "ongoing", label: "In Progress" },
              ]}
            />
          </Field>
          <Field label="Rentang tanggal">
            <DateRangePicker
              start={draft.tanggalMulai ?? ""}
              end={draft.tanggalAkhir ?? ""}
              onChange={(s, e) => setDraft({ ...draft, tanggalMulai: s, tanggalAkhir: e })}
              className="w-full"
            />
          </Field>
          <Field label="Rentang nilai">
            <div className="flex items-center gap-2">
              <Input type="number" placeholder="Min" value={draft.nilaiMin ?? ""} onChange={set("nilaiMin")} />
              <span className="text-fg-subtle">–</span>
              <Input type="number" placeholder="Max" value={draft.nilaiMax ?? ""} onChange={set("nilaiMax")} />
            </div>
          </Field>
          <Field label="Attempt ke">
            <Input placeholder="Semua attempt" value={draft.attemptKe ?? ""} onChange={set("attemptKe")} />
          </Field>
        </div>

        <Field label="Tryout" hint="Pilih satu tryout (klik lagi untuk batal). Kosongkan tanggal mulai untuk melihat semua tanggal.">
          <div className="overflow-hidden rounded-2xl border border-line">
            <div className="border-b border-line p-2">
              <SearchInput
                value={cariTryout}
                onChange={(e) => setCariTryout(e.target.value)}
                onClear={() => setCariTryout("")}
                placeholder="Cari judul tryout…"
              />
            </div>
            <ul role="radiogroup" aria-label="Tryout" className="max-h-52 overflow-y-auto p-1.5">
              {tryoutTampil.length === 0 && (
                <li className="px-3 py-4 text-center text-sm text-fg-subtle">Tidak ada tryout yang cocok.</li>
              )}
              {tryoutTampil.map((t) => {
                const aktif = draft.selectedTryouts[0] === t.id_tryout;
                return (
                  <li key={t.id_tryout}>
                    <button
                      type="button"
                      role="radio"
                      aria-checked={aktif}
                      onClick={() => toggleTryout(t.id_tryout)}
                      className={cn(
                        "flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm transition-colors",
                        aktif ? "bg-accent-50 font-semibold text-fg" : "text-fg hover:bg-surface",
                      )}
                    >
                      <span className="min-w-0 flex-1 truncate">{t.judul}</span>
                      {aktif && <FiCheck className="shrink-0 text-accent-dark" />}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </Field>
      </div>
    </Modal>
  );
}
