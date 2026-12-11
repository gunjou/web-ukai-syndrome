import React from "react";
import { FiLayers } from "react-icons/fi";
import { AiOutlineSwap } from "react-icons/ai";
import { BsTrash3 } from "react-icons/bs";
import { LuCalendarClock, LuPencil } from "react-icons/lu";

import { Modal, Button, IconButton, Table, Th, Td, Tr, EmptyState } from "../../../../components/ui";
import GroupJadwalInfo, { getGroupTargetLabel } from "./GroupJadwalInfo.jsx";
import { getTargetName } from "../jadwalTarget.js";

// ========================================================================
// MODAL - DAFTAR KELAS / KELOMPOK DALAM 1 GROUP JADWAL (v2/group)
// Aksi di modal ini hanya berlaku untuk 1 jadwal yang dipilih
// (memakai endpoint jadwal satuan yang lama).
// ========================================================================

const GroupKelasModal = ({ group, onClose, onEdit, onReschedule, onSwitchMentor, onDelete }) => {
  if (!group) return null;

  const label = getGroupTargetLabel(group);
  const classes = Array.isArray(group.classes) ? group.classes : [];

  // Gabungkan data group + item kelas agar bentuknya sama seperti 1 jadwal
  const toJadwal = (item) => {
    const { classes: _classes, count: _count, ...rest } = group;
    return { ...rest, ...item };
  };

  return (
    <Modal icon={<FiLayers />} eyebrow="Group jadwal"
      open
      onClose={onClose}
      size="lg"
      title={`Daftar ${label}`}
      description={`Aksi di daftar ini hanya berlaku untuk ${label.toLowerCase()} yang dipilih`}
      footer={<Button variant="secondary" onClick={onClose}>Tutup</Button>}
    >
      <div className="space-y-4">
        <GroupJadwalInfo group={group} />

        <div className="overflow-hidden rounded-xl border border-line">
          {classes.length === 0 ? (
            <EmptyState title={`Tidak ada ${label.toLowerCase()}`} />
          ) : (
            <Table maxHeight={360}>
              <thead>
                <tr>
                  <Th className="w-12">No</Th>
                  <Th>Nama {label}</Th>
                  <Th align="right">Aksi</Th>
                </tr>
              </thead>
              <tbody>
                {classes.map((item, index) => {
                  const nama = getTargetName(item);
                  return (
                    <Tr key={item.id_jadwal}>
                      <Td muted className="tabular-nums">{index + 1}</Td>
                      <Td className="font-semibold">{nama}</Td>
                      <Td>
                        <div className="flex justify-end gap-1.5">
                          <IconButton label={`Edit jadwal ${nama}`} onClick={() => onEdit(toJadwal(item))}>
                            <LuPencil />
                          </IconButton>
                          <IconButton label={`Switch mentor ${nama}`} onClick={() => onSwitchMentor(toJadwal(item))}>
                            <AiOutlineSwap />
                          </IconButton>
                          <IconButton label={`Reschedule ${nama}`} onClick={() => onReschedule(toJadwal(item))}>
                            <LuCalendarClock />
                          </IconButton>
                          <IconButton label={`Hapus jadwal ${nama}`} tone="danger" onClick={() => onDelete(item.id_jadwal)}>
                            <BsTrash3 />
                          </IconButton>
                        </div>
                      </Td>
                    </Tr>
                  );
                })}
              </tbody>
            </Table>
          )}
        </div>
      </div>
    </Modal>
  );
};

export default GroupKelasModal;
