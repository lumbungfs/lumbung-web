<script lang="ts" module>
  export interface Question {
    title: string;
    message?: string;
    /** Shows a text field with this start value. */
    value?: string;
    /** Returns what is wrong with the text, if anything. */
    check?: (text: string) => string | undefined;
    ok: string;
    cancel?: string;
    danger?: boolean;
  }
</script>

<script lang="ts">
  import { tick } from 'svelte';

  let el: HTMLDialogElement;
  let input = $state<HTMLInputElement>();
  let q = $state<Question | null>(null);
  let text = $state('');
  let problem = $state('');
  let answer: (v: string | null) => void = () => {};

  /** Resolves to the text (empty without a text field), or null when cancelled. */
  export async function ask(question: Question): Promise<string | null> {
    q = question;
    text = question.value ?? '';
    problem = '';
    el.returnValue = '';
    await tick();
    el.showModal();
    if (input) {
      input.focus();
      const dot = text.lastIndexOf('.');
      input.setSelectionRange(0, dot > 0 ? dot : text.length); // leave the extension alone
    }
    return new Promise((resolve) => (answer = resolve));
  }
</script>

<dialog
  bind:this={el}
  aria-labelledby="dialog-title"
  class="m-auto w-[min(25rem,calc(100vw-2rem))] rounded-2xl bg-surface p-6 text-ink shadow-2xl backdrop:bg-black/35"
  onclose={() => answer(el.returnValue === 'ok' ? text.trim() : null)}
  onclick={(e) => e.target === el && el.close()}
>
  {#if q}
    <form
      method="dialog"
      onsubmit={(e) => {
        problem = (q?.value !== undefined && q.check?.(text.trim())) || '';
        if (problem) e.preventDefault();
      }}
    >
      <h2 id="dialog-title" class="text-[17px] font-semibold break-words">{q.title}</h2>
      {#if q.message}<p class="mt-2 text-[14px] leading-5 text-mute">{q.message}</p>{/if}
      {#if q.value !== undefined}
        <input
          bind:this={input}
          bind:value={text}
          aria-label="Name"
          aria-invalid={!!problem}
          autocomplete="off"
          spellcheck="false"
          class="mt-4 h-10 w-full rounded-lg border border-edge px-3 text-[14px]"
        />
        {#if problem}<p role="alert" class="mt-2 text-[13px] text-danger">{problem}</p>{/if}
      {/if}
      <div class="mt-6 flex justify-end gap-2">
        <button type="button" class="btn-plain" onclick={() => el.close()}>{q.cancel ?? 'Cancel'}</button>
        <button type="submit" value="ok" class="btn-dark {q.danger ? 'bg-[#c22a1f]! text-white! hover:bg-[#a32319]!' : ''}">{q.ok}</button>
      </div>
    </form>
  {/if}
</dialog>
