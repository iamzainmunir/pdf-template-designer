import { useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { DesignerLayout } from '@/components/DesignerLayout';
import { useDesignerStore } from '@/store/designerStore';
import { templatesApi } from '@/api/client';
import { STARTER_TEMPLATES, STARTER_LOAD_KEY } from '@/lib/starterTemplates';
import type { Page } from '@/types';

export function DesignerPage() {
  const [searchParams] = useSearchParams();
  const editId = searchParams.get('edit');
  const cloneId = searchParams.get('clone');
  const { setPages, setGlobalVariables, setCurrentTemplate } = useDesignerStore();

  useEffect(() => {
    const starterKey = sessionStorage.getItem(STARTER_LOAD_KEY);
    if (starterKey) {
      sessionStorage.removeItem(STARTER_LOAD_KEY);
      const starter = STARTER_TEMPLATES[starterKey];
      if (starter?.pages?.length) {
        setPages(starter.pages);
        setGlobalVariables({});
        setCurrentTemplate(null, null);
        return;
      }
    }

    const id = editId ?? cloneId;
    if (!id) {
      setCurrentTemplate(null, null);
      return;
    }
    templatesApi
      .get(id)
      .then((t) => {
        const pages = (t.pages ?? []) as Page[];
        const vars = (t.globalVariables ?? {}) as Record<string, string | unknown[]>;
        setPages(pages.length > 0 ? pages : []);
        setGlobalVariables(vars);
        setCurrentTemplate(cloneId ? null : t._id, cloneId ? null : t.name);
      })
      .catch(() => setCurrentTemplate(null, null));
  }, [editId, cloneId, setPages, setGlobalVariables, setCurrentTemplate]);

  return <DesignerLayout />;
}
