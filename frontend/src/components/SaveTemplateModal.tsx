import { useState, useEffect } from 'react';
import { useDesignerStore } from '@/store/designerStore';
import { templatesApi } from '@/api/client';
import { checkVariableUniqueness } from '@/lib/variableValidation';

interface SaveTemplateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved?: () => void;
}

export function SaveTemplateModal({ isOpen, onClose, onSaved }: SaveTemplateModalProps) {
  const {
    pages,
    globalVariables,
    currentTemplateId,
    currentTemplateName,
    setCurrentTemplate,
  } = useDesignerStore();
  const [name, setName] = useState(currentTemplateName ?? 'Untitled');
  const [description, setDescription] = useState('');
  const [visibility, setVisibility] = useState<'private' | 'public'>('private');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) setName(currentTemplateName ?? 'Untitled');
  }, [isOpen, currentTemplateName]);

  const allElements = pages.flatMap((p) => p.elements);
  const { valid: variablesValid } = checkVariableUniqueness(allElements);

  const handleSave = async () => {
    if (!variablesValid) {
      setError('Fix duplicate or invalid variable names first.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      if (currentTemplateId) {
        await templatesApi.update(currentTemplateId, {
          name,
          description,
          visibility,
          pages,
          globalVariables,
        });
      } else {
        const created = await templatesApi.create({
          name,
          description,
          visibility,
          pages,
          globalVariables,
        });
        setCurrentTemplate(created._id, created.name);
      }
      onSaved?.();
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Save failed');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-sm rounded-lg bg-white p-6 shadow-xl">
        <h2 className="text-lg font-semibold">
          {currentTemplateId ? 'Save template' : 'Save as new template'}
        </h2>
        <div className="mt-4 space-y-3">
          <div>
            <label className="block text-xs text-neutral-600">Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded border border-neutral-200 px-2 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-neutral-600">Description</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1 w-full rounded border border-neutral-200 px-2 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-neutral-600">Visibility</label>
            <select
              value={visibility}
              onChange={(e) => setVisibility(e.target.value as 'private' | 'public')}
              className="mt-1 w-full rounded border border-neutral-200 px-2 py-1.5 text-sm"
            >
              <option value="private">Private</option>
              <option value="public">Public</option>
            </select>
          </div>
        </div>
        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
        <div className="mt-6 flex gap-2">
          <button
            type="button"
            onClick={handleSave}
            disabled={loading || !variablesValid}
            className="rounded bg-neutral-800 px-3 py-1.5 text-sm text-white hover:bg-neutral-700 disabled:opacity-50"
          >
            {loading ? 'Saving…' : 'Save'}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-neutral-200 px-3 py-1.5 text-sm hover:bg-neutral-100"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
