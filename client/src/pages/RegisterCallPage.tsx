import { CallForm } from '../components/calls/CallForm';
import { PageHeader } from '../components/layout/PageHeader';

export function RegisterCallPage() {
  return (
    <>
      <PageHeader
        title="Register a New Call"
        subtitle="Same fields as the original Call Register form."
      />
      <CallForm />
    </>
  );
}
