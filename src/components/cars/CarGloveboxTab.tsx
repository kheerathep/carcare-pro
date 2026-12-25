import { useRef, useState } from 'react';
import { ExternalLink, FileText, Trash2, Upload } from 'lucide-react';
import toast from 'react-hot-toast';
import { useCreateCarDocument, useDeleteCarDocument } from '../../hooks/useCarCareData';
import { uploadToBucket } from '../../services/api';
import { useAuthStore } from '../../store/useAuthStore';
import type { CarDocument } from '../../types/database';
import { formatThaiDate, getDocumentTypeLabel } from '../../utils/formatters';
import ConfirmDialog from '../ui/ConfirmDialog';
import EmptyState from '../ui/EmptyState';
import Modal from '../ui/Modal';

interface CarGloveboxTabProps {
  carId: string;
  documents: CarDocument[];
}

export default function CarGloveboxTab({ carId, documents }: CarGloveboxTabProps) {
  const userId = useAuthStore((state) => state.session?.user?.id);
  const createDoc = useCreateCarDocument();
  const deleteDoc = useDeleteCarDocument();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<CarDocument | null>(null);
  const [docName, setDocName] = useState('');
  const [docType, setDocType] = useState('registration');
  const [docFile, setDocFile] = useState<File | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId || !docFile) {
      toast.error('กรุณาเลือกไฟล์เอกสาร');
      return;
    }

    try {
      setIsUploading(true);
      const fileUrl = await uploadToBucket('car-documents', userId, docFile, {
        folder: carId,
        compress: docFile.type.startsWith('image/'),
      });
      await createDoc.mutateAsync({
        car_id: carId,
        document_name: docName.trim() || docFile.name,
        document_type: docType,
        file_url: fileUrl,
      });
      toast.success('อัปโหลดเอกสารเรียบร้อย');
      setIsModalOpen(false);
      setDocName('');
      setDocFile(null);
      if (fileRef.current) fileRef.current.value = '';
    } catch (error) {
      console.error(error);
      toast.error('อัปโหลดเอกสารไม่สำเร็จ');
    } finally {
      setIsUploading(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteDoc.mutateAsync({ docId: deleteTarget.id, carId });
      toast.success('ลบเอกสารเรียบร้อย');
      setDeleteTarget(null);
    } catch {
      toast.error('ไม่สามารถลบเอกสารได้');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            เอกสารประจำรถ ({documents.length})
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            เก็บสำเนาเล่มทะเบียน กรมธรรม์ พ.ร.บ. หรือใบเสร็จสำคัญไว้เปิดดูได้ทุกที่
          </p>
        </div>
        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          className="h-9 px-3.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
        >
          <Upload size={14} />
          อัปโหลดเอกสาร
        </button>
      </div>

      {documents.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="ยังไม่มีเอกสารในเก๊ะหน้ารถ"
          description="อัปโหลดสำเนาทะเบียนรถ กรมธรรม์ประกันภัย หรือใบเสร็จเพื่อความสะดวกเมื่อใช้งาน"
          actionLabel="อัปโหลดเอกสารแรก"
          onAction={() => setIsModalOpen(true)}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {documents.map((doc) => (
            <div
              key={doc.id}
              className="p-4 rounded-2xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-col justify-between gap-4"
            >
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary-50 dark:bg-primary-500/15 text-primary-600 dark:text-primary-400 flex items-center justify-center shrink-0">
                  <FileText size={19} />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                    {doc.document_name}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {getDocumentTypeLabel(doc.document_type)}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    เพิ่มเมื่อ {formatThaiDate(doc.created_at)}
                  </p>
                </div>
              </div>

              <div className="flex gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <a
                  href={doc.file_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                >
                  <ExternalLink size={13} />
                  เปิดดูเอกสาร
                </a>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(doc)}
                  aria-label="ลบเอกสาร"
                  className="h-9 w-9 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 inline-flex items-center justify-center"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="อัปโหลดเอกสารประจำรถ"
        subtitle="รองรับไฟล์รูปภาพและ PDF"
        footer={
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="flex-1 h-11 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-sm font-semibold"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              form="doc-upload-form"
              disabled={isUploading || !docFile}
              className="flex-1 h-11 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-sm font-semibold disabled:opacity-50"
            >
              {isUploading ? 'กำลังอัปโหลด...' : 'อัปโหลด'}
            </button>
          </div>
        }
      >
        <form id="doc-upload-form" onSubmit={(e) => void handleUpload(e)} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              ชื่อเอกสาร
            </label>
            <input
              type="text"
              placeholder="เช่น กรมธรรม์ประกันชั้น 1 ปี 2569"
              value={docName}
              onChange={(e) => setDocName(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-primary-500 outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              ประเภทเอกสาร
            </label>
            <select
              value={docType}
              onChange={(e) => setDocType(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-primary-500 outline-none"
            >
              <option value="registration">เล่มทะเบียน / สำเนารถ</option>
              <option value="insurance">กรมธรรม์ประกันภัย</option>
              <option value="tax">ป้ายภาษี / พ.ร.บ.</option>
              <option value="receipt">ใบเสร็จ / ใบกำกับภาษี</option>
              <option value="other">เอกสารทั่วไป</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              เลือกไฟล์ *
            </label>
            <input
              ref={fileRef}
              type="file"
              required
              accept="image/*,.pdf"
              onChange={(e) => setDocFile(e.target.files?.[0] ?? null)}
              className="w-full text-sm text-slate-600 dark:text-slate-300 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-primary-50 file:text-primary-700 hover:file:bg-primary-100 dark:file:bg-primary-500/20 dark:file:text-primary-300"
            />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDelete()}
        title="ลบเอกสาร"
        description={deleteTarget ? `ต้องการลบเอกสาร "${deleteTarget.document_name}" ใช่หรือไม่?` : ''}
        isLoading={deleteDoc.isPending}
      />
    </div>
  );
}
