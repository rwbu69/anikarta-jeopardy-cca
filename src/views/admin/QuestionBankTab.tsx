import React, { useState } from 'react';
import { Plus, Trash2, Edit3, Check, X } from 'lucide-react';
import type { Question } from '../../types/game';
import { useGameStore } from '../../store/useGameStore';
import { Button } from '../../components/ui';
import { ConfirmationDialog } from '../../components/modals/ConfirmationDialog';
import { QuestionEditorModal } from './QuestionEditorModal';

interface EditorState {
  catIndex: number;
  qIndex: number | null;
  question: Question;
}

export const QuestionBankTab: React.FC = () => {
  const { categories, saveCategories } = useGameStore();
  const [newCategoryName, setNewCategoryName] = useState('');
  const [editor, setEditor] = useState<EditorState | null>(null);
  const [deleteCategory, setDeleteCategory] = useState<number | null>(null);
  const [deleteQuestion, setDeleteQuestion] = useState<{ catIndex: number; qIndex: number } | null>(null);
  const [renamingCategoryId, setRenamingCategoryId] = useState<string | null>(null);
  const [categoryNameDraft, setCategoryNameDraft] = useState('');

  const addCategory = (event: React.FormEvent) => {
    event.preventDefault();
    if (!newCategoryName.trim()) return;
    const stamp = Date.now();
    saveCategories([...categories, {
      id: `cat_${stamp}`,
      category: newCategoryName.trim(),
      questions: [100, 200, 300, 400, 500].map(points => ({
        id: `c_${stamp}_${points}`,
        points,
        title: '',
        artist: '',
        audio: ''
      }))
    }]);
    setNewCategoryName('');
  };

  const saveEditor = () => {
    if (!editor) return;
    const categoriesCopy = [...categories];
    const questions = [...categoriesCopy[editor.catIndex].questions];
    if (editor.qIndex === null) questions.push(editor.question);
    else questions[editor.qIndex] = editor.question;
    categoriesCopy[editor.catIndex].questions = questions;
    saveCategories(categoriesCopy);
    setEditor(null);
  };

  const saveCategoryName = (event: React.FormEvent, catIndex: number) => {
    event.preventDefault();
    const categoryName = categoryNameDraft.trim();
    if (!categoryName) return;
    const updatedCategories = categories.map((category, index) =>
      index === catIndex ? { ...category, category: categoryName } : category
    );
    saveCategories(updatedCategories);
    setRenamingCategoryId(null);
  };

  return (
    <div style={{ width: '100%' }}>
      <form onSubmit={addCategory} className="panel-card" style={{ padding: '16px 20px', marginBottom: '28px', display: 'flex', gap: '12px', alignItems: 'center' }}>
        <input
          type="text"
          className="form-input"
          placeholder="Nama Kategori Baru"
          value={newCategoryName}
          onChange={(event) => setNewCategoryName(event.target.value)}
          style={{ flex: 1 }}
        />
        <Button type="submit" variant="primary" icon={<Plus size={16} />}>Tambah Kategori</Button>
      </form>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
        {categories.map((category, catIndex) => (
          <div key={category.id || catIndex} className="panel" style={{ padding: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              {renamingCategoryId === category.id ? (
                <form onSubmit={event => saveCategoryName(event, catIndex)} style={{ display: 'flex', gap: '8px', flex: 1, marginRight: '12px' }}>
                  <input
                    className="form-input"
                    aria-label="Nama kategori"
                    value={categoryNameDraft}
                    onChange={event => setCategoryNameDraft(event.target.value)}
                    autoFocus
                    required
                  />
                  <Button type="submit" variant="success" size="sm" isIconOnly aria-label="Simpan nama kategori" icon={<Check size={14} />} />
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    isIconOnly
                    aria-label="Batalkan edit kategori"
                    onClick={() => setRenamingCategoryId(null)}
                    icon={<X size={14} />}
                  />
                </form>
              ) : (
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <h3 className="font-display" style={{ fontSize: '1.3rem' }}>{category.category}</h3>
                  <Button
                    variant="ghost"
                    size="sm"
                    isIconOnly
                    aria-label={`Ubah nama kategori ${category.category}`}
                    onClick={() => {
                      setRenamingCategoryId(category.id);
                      setCategoryNameDraft(category.category);
                    }}
                    icon={<Edit3 size={14} />}
                  />
                </div>
              )}
              <div style={{ display: 'flex', gap: '8px' }}>
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<Plus size={14} />}
                  onClick={() => setEditor({
                    catIndex,
                    qIndex: null,
                    question: {
                      id: `c_${Date.now()}`,
                      points: (category.questions.length + 1) * 100,
                      title: '',
                      artist: '',
                      audio: ''
                    }
                  })}
                >
                  Tambah Soal
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  isIconOnly
                  onClick={() => setDeleteCategory(catIndex)}
                  aria-label={`Hapus kategori ${category.category}`}
                  icon={<Trash2 size={14} />}
                />
              </div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {category.questions.map((question, qIndex) => (
                <div key={question.id || qIndex} className="panel-card" style={{ padding: '12px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flex: 1 }}>
                    <span className="font-mono" style={{ fontWeight: 800, color: 'var(--color-accent-rose)', minWidth: '70px' }}>{question.points} PTS</span>
                    <div>
                      {question.animeTitle && (
                        <span style={{
                          display: 'inline-block',
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          color: 'var(--color-accent-rose)',
                          background: 'var(--color-accent-rose-soft)',
                          padding: '2px 8px',
                          borderRadius: '6px',
                          marginRight: '8px'
                        }}>
                          {question.animeTitle}
                        </span>
                      )}
                      <strong>{question.title || '(Belum ada judul)'}</strong>
                      <span style={{ color: 'var(--text-sub)', marginLeft: '8px' }}>{question.artist || '(Belum ada artis)'}</span>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <Button
                      variant="secondary"
                      size="sm"
                      isIconOnly
                      onClick={() => setEditor({ catIndex, qIndex, question: { ...question } })}
                      aria-label={`Edit soal ${question.title || qIndex + 1}`}
                      icon={<Edit3 size={14} />}
                    />
                    <Button
                      variant="danger"
                      size="sm"
                      isIconOnly
                      onClick={() => setDeleteQuestion({ catIndex, qIndex })}
                      aria-label={`Hapus soal ${question.title || qIndex + 1}`}
                      icon={<Trash2 size={14} />}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {editor && (
        <QuestionEditorModal
          question={editor.question}
          isEdit={editor.qIndex !== null}
          onChange={(question) => setEditor({ ...editor, question })}
          onCancel={() => setEditor(null)}
          onSave={saveEditor}
        />
      )}
      <ConfirmationDialog
        open={deleteCategory !== null}
        title="Hapus kategori?"
        description={deleteCategory !== null ? `Kategori "${categories[deleteCategory]?.category}" beserta seluruh soalnya akan dihapus.` : ''}
        confirmLabel="Hapus Kategori"
        onCancel={() => setDeleteCategory(null)}
        onConfirm={() => {
          if (deleteCategory !== null) saveCategories(categories.filter((_, index) => index !== deleteCategory));
          setDeleteCategory(null);
        }}
      />
      <ConfirmationDialog
        open={deleteQuestion !== null}
        title="Hapus soal?"
        description={deleteQuestion ? `Soal "${categories[deleteQuestion.catIndex]?.questions[deleteQuestion.qIndex]?.title || '(Tanpa judul)'}" akan dihapus.` : ''}
        confirmLabel="Hapus Soal"
        onCancel={() => setDeleteQuestion(null)}
        onConfirm={() => {
          if (deleteQuestion) {
            const copy = [...categories];
            copy[deleteQuestion.catIndex].questions = copy[deleteQuestion.catIndex].questions.filter((_, index) => index !== deleteQuestion.qIndex);
            saveCategories(copy);
          }
          setDeleteQuestion(null);
        }}
      />
    </div>
  );
};
