import { DEMO_LOGIN } from './login';

const link = 'inline-flex min-h-11 items-center font-semibold underline underline-offset-4 sm:min-h-0';

/** Says whose numbers these are, for someone who came in with the demo login. */
export function DemoBar({ onLeave }: { onLeave: () => void }) {
  return (
    <aside aria-label="About this demo" className="border-b border-line bg-brand-soft text-sm">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-5 px-4 py-2 sm:px-8 sm:py-2.5">
        <p className="min-w-0 basis-full text-pretty sm:flex-1 sm:basis-auto">
          <strong>You’re signed in as {DEMO_LOGIN.username}.</strong> The people and numbers are made up. Change anything you like: reloading starts it over.
        </p>
        <a href="/signup" className={link}>Create an account</a>
        <button type="button" onClick={onLeave} className={`${link} cursor-pointer`}>Leave the demo</button>
      </div>
    </aside>
  );
}
