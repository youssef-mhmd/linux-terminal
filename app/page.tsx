import Loader from '@/components/Loader';

export default function Page() {
  return (
    <>
      <div className="wall" aria-hidden="true" />
      <h1 className="sr">Linux practice desktop</h1>
      <Loader />
    </>
  );
}
