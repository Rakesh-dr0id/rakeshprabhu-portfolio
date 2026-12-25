import { Site } from '@/components/Site';
import { Start } from '@/components/Start';
import { person } from '@/data/site';

const card = {
  '@context': 'https://schema.org',
  '@type': 'Person',
  name: person.name,
  jobTitle: 'Senior Software Developer',
  sameAs: person.links.map((l) => l.href),
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(card) }} />
      <Site />
      <Start />
    </>
  );
}
