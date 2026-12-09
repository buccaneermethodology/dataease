import type { Editor } from 'tinymce'
declare const editor: Editor
declare const richCleanup: {add(id: string, release: (invocation: {enterVendor():void})=>void):void}
richCleanup.add('rich:sdk', invocation => {
        invocation.enterVendor()
        editor.editorManager.remove(editor)
      })
