import { useScope } from '../../hooks/useScope';
import Brand from '../ui/Brand';

const SignedOut = () => {
  const { setParams } = useScope();
  return (
    <main className="grid h-full place-items-center bg-canvas p-6">
      <div className="w-full max-w-sm">
        <Brand />
        <h1 className="mt-8 text-2xl font-semibold tracking-tight">You&apos;re signed out</h1>
        <p className="mt-2 text-muted">
          Your rules, incidents and saved views are still on this device. This is a demo, so there is
          no password to enter.
        </p>
        <button
          type="button"
          className="btn btn-primary mt-6 h-10 px-5"
          onClick={() => setParams({ auth: null })}
        >
          Sign in
        </button>
      </div>
    </main>
  );
};

export default SignedOut;
