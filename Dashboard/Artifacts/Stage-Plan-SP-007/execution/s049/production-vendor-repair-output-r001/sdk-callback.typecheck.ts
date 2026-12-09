import tinymce from 'tinymce/tinymce'
import type { CleanupScope } from '@/custom-component/filter-copy/mvp-filter-paste-cleanup'
type RichEditor = NonNullable<ReturnType<typeof tinymce.get>>
declare const editor: RichEditor
declare const richCleanup: CleanupScope
richCleanup.add('rich:sdk', invocation => {
        invocation.enterVendor()
        editor.editorManager.remove(editor)
      })
