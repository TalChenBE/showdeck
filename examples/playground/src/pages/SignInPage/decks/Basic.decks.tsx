import { AuthTemplate, SignInForm } from '@valence/ui';

export default function SignInPage() {
  return (
    <AuthTemplate
      aside={
        <figure style={{ alignSelf: 'end', margin: 0, display: 'grid', gap: 'var(--vl-space-4)' }}>
          <vl-rating value={5} readonly />
          <blockquote
            style={{
              margin: 0,
              fontSize: 'var(--vl-text-xl)',
              fontWeight: 600,
              letterSpacing: '-0.01em',
            }}
          >
            “We rebuilt our whole app on Valence in a month. Every screen already looked like it
            belonged.”
          </blockquote>
          <figcaption style={{ color: 'var(--vl-color-text-muted)' }}>
            Marie Curie, Head of Design at Radium Labs
          </figcaption>
        </figure>
      }
      footer="By signing in you agree to the Terms and the Privacy Policy."
    >
      <SignInForm />
    </AuthTemplate>
  );
}
