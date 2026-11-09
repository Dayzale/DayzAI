import React, { useState, useRef } from 'react';
import {
  Archive,
  Upload,
  Search,
  FileText,
  Image as ImageIcon,
  Code,
  Trash2,
  Download,
  MessageSquare,
  Eye,
  Tag,
  ShieldCheck,
  X,
  FileSpreadsheet,
  ArrowLeft,
} from 'lucide-react';
import { VaultDocument, ThemeMode } from '../types';

interface VaultViewProps {
  documents: VaultDocument[];
  onUploadDocument: (file: File, tags: string[]) => Promise<void>;
  onDeleteDocument: (id: string) => void;
  onOpenInChat: (doc: VaultDocument) => void;
  isE2EEEnabled: boolean;
  theme: ThemeMode;
  onBackToChat: () => void;
}

const COMMON_TAGS = ['Все', 'Учеба', 'Домашка', 'Конспекты', 'Личное', 'Код & Проекты'];

export const VaultView: React.FC<VaultViewProps> = ({
  documents,
  onUploadDocument,
  onDeleteDocument,
  onOpenInChat,
  isE2EEEnabled,
  theme,
  onBackToChat,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState('Все');
  const [previewDoc, setPreviewDoc] = useState<VaultDocument | null>(null);
  const [uploadTag, setUploadTag] = useState('Учеба');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isLight = theme === 'light';

  const filteredDocs = documents.filter((doc) => {
    const matchesTag = selectedTag === 'Все' || doc.tags.includes(selectedTag);
    const matchesQuery =
      doc.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (doc.textContent && doc.textContent.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesTag && matchesQuery;
  });

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    for (let i = 0; i < files.length; i++) {
      await onUploadDocument(files[i], [uploadTag]);
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return bytes + ' Б';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' КБ';
    return (bytes / (1024 * 1024)).toFixed(1) + ' МБ';
  };

  const downloadDoc = (doc: VaultDocument) => {
    const link = document.createElement('a');
    link.href = `data:${doc.mimeType};base64,${doc.data}`;
    link.download = doc.name;
    link.click();
  };

  const getDocIcon = (mimeType: string) => {
    if (mimeType.startsWith('image/')) return <ImageIcon className="w-5 h-5 text-pink-400" />;
    if (mimeType.includes('pdf')) return <FileText className="w-5 h-5 text-red-400" />;
    if (mimeType.includes('sheet') || mimeType.includes('csv'))
      return <FileSpreadsheet className="w-5 h-5 text-emerald-400" />;
    if (mimeType.includes('json') || mimeType.includes('javascript') || mimeType.includes('typescript'))
      return <Code className="w-5 h-5 text-amber-400" />;
    return <FileText className="w-5 h-5 text-indigo-400" />;
  };

  const totalBytes = documents.reduce((acc, d) => acc + (d.size || 0), 0);

  return (
    <div
      className={`flex-1 overflow-y-auto p-4 md:p-6 transition-colors ${
        isLight ? 'bg-[#fcfcfd] text-zinc-900' : 'bg-black text-zinc-100'
      }`}
    >
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Back button & Title Bar */}
        <div className="flex items-center justify-between">
          <button
            onClick={onBackToChat}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition ${
              isLight
                ? 'bg-white hover:bg-zinc-100 text-zinc-700 border-zinc-200'
                : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border-zinc-800'
            }`}
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Вернуться в чат</span>
          </button>

          <div className="text-xs text-zinc-500">
            {documents.length} файлов ({formatFileSize(totalBytes)}) • E2EE Защита
          </div>
        </div>

        {/* Minimal Banner */}
        <div
          className={`p-5 rounded-2xl border transition-colors ${
            isLight
              ? 'bg-gradient-to-r from-purple-50 via-indigo-50 to-white border-purple-100 text-zinc-900'
              : 'bg-zinc-950 border-zinc-800/80 text-zinc-100'
          }`}
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Archive className="w-5 h-5 text-purple-500" />
                <h1 className="text-lg md:text-xl font-semibold">
                  Хранилище Документов DayzAI
                </h1>
              </div>
              <p className={`text-xs max-w-xl ${isLight ? 'text-zinc-600' : 'text-zinc-400'}`}>
                Зашифрованный сейф для конспектов, файлов и домашних заданий. Нажмите «Спросить в чате», чтобы задать вопрос ИИ по документу.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                onChange={handleFileChange}
                multiple
                className="hidden"
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-md transition"
              >
                <Upload className="w-4 h-4" />
                <span>Загрузить в Vault</span>
              </button>
            </div>
          </div>
        </div>

        {/* Filter and Search Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {COMMON_TAGS.map((tag) => (
              <button
                key={tag}
                onClick={() => setSelectedTag(tag)}
                className={`px-3 py-1 rounded-lg text-xs font-medium transition ${
                  selectedTag === tag
                    ? 'bg-indigo-600 text-white'
                    : isLight
                    ? 'bg-white text-zinc-600 border border-zinc-200 hover:bg-zinc-50'
                    : 'bg-zinc-900 text-zinc-400 hover:text-zinc-200 border border-zinc-800'
                }`}
              >
                {tag}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none" />
            <input
              type="text"
              placeholder="Поиск по документам..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={`w-full pl-8 pr-3 py-1.5 rounded-xl text-xs border focus:outline-none focus:border-indigo-500 ${
                isLight
                  ? 'bg-white border-zinc-200 text-zinc-900 placeholder-zinc-400'
                  : 'bg-zinc-900 border-zinc-800 text-zinc-200 placeholder-zinc-500'
              }`}
            />
          </div>
        </div>

        {/* Documents Grid */}
        {filteredDocs.length === 0 ? (
          <div
            className={`p-10 text-center rounded-2xl border space-y-2 ${
              isLight ? 'bg-white border-zinc-200 text-zinc-500' : 'bg-zinc-950 border-zinc-800/80 text-zinc-400'
            }`}
          >
            <Archive className="w-8 h-8 mx-auto text-zinc-400" />
            <p className="text-sm font-medium">
              {searchQuery ? 'Ничего не найдено' : 'В хранилище пока нет документов'}
            </p>
            <p className="text-xs text-zinc-500">
              Нажмите кнопку «Загрузить в Vault», чтобы добавить первый файл.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredDocs.map((doc) => (
              <div
                key={doc.id}
                className={`p-4 rounded-xl border transition flex flex-col justify-between space-y-3 ${
                  isLight
                    ? 'bg-white hover:border-zinc-300 border-zinc-200 shadow-xs'
                    : 'bg-zinc-950 hover:bg-zinc-900/60 border-zinc-800'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`p-2 rounded-xl shrink-0 ${
                      isLight ? 'bg-zinc-50 border border-zinc-200' : 'bg-zinc-900 border border-zinc-800'
                    }`}
                  >
                    {getDocIcon(doc.mimeType)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-medium text-xs truncate" title={doc.name}>
                      {doc.name}
                    </h3>
                    <div className="flex items-center gap-2 mt-1 text-[11px] text-zinc-500">
                      <span>{formatFileSize(doc.size)}</span>
                      <span>•</span>
                      <span>{new Date(doc.createdAt).toLocaleDateString('ru-RU')}</span>
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center justify-between pt-2 border-t border-zinc-800/20 text-xs">
                  <button
                    onClick={() => onOpenInChat(doc)}
                    className="flex items-center gap-1 text-indigo-500 hover:text-indigo-600 font-medium transition"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>В чат</span>
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => setPreviewDoc(doc)}
                      className={`p-1.5 rounded-lg transition ${
                        isLight ? 'text-zinc-500 hover:bg-zinc-100' : 'text-zinc-400 hover:bg-zinc-800'
                      }`}
                      title="Предпросмотр"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => downloadDoc(doc)}
                      className={`p-1.5 rounded-lg transition ${
                        isLight ? 'text-zinc-500 hover:bg-zinc-100' : 'text-zinc-400 hover:bg-zinc-800'
                      }`}
                      title="Скачать"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => onDeleteDocument(doc.id)}
                      className="p-1.5 rounded-lg text-zinc-400 hover:text-red-500 transition"
                      title="Удалить"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Preview Modal */}
        {previewDoc && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
            <div
              className={`w-full max-w-2xl max-h-[85vh] flex flex-col rounded-2xl border shadow-2xl overflow-hidden ${
                isLight ? 'bg-white border-zinc-200 text-zinc-900' : 'bg-zinc-950 border-zinc-800 text-zinc-100'
              }`}
            >
              <div className="flex items-center justify-between p-4 border-b border-zinc-800/40">
                <span className="font-semibold text-sm truncate">{previewDoc.name}</span>
                <button
                  onClick={() => setPreviewDoc(null)}
                  className="p-1 rounded-lg text-zinc-400 hover:bg-zinc-800"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-4 text-xs">
                {previewDoc.mimeType.startsWith('image/') ? (
                  <img
                    src={`data:${previewDoc.mimeType};base64,${previewDoc.data}`}
                    alt={previewDoc.name}
                    className="max-h-[60vh] mx-auto rounded-lg object-contain"
                  />
                ) : previewDoc.textContent ? (
                  <pre
                    className={`p-3 rounded-lg font-mono whitespace-pre-wrap ${
                      isLight ? 'bg-zinc-50 text-zinc-800' : 'bg-zinc-900 text-zinc-200'
                    }`}
                  >
                    {previewDoc.textContent}
                  </pre>
                ) : (
                  <div className="text-center py-10 text-zinc-400">
                    Бинарный файл. Можно скачать или отправить в чат DayzAI.
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
