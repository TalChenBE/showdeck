import { TeamTable } from '@valence/ui';

export default function Basic() {
  return (
    <TeamTable
      members={[
        {
          name: 'Grace Hopper',
          email: 'grace@valence.dev',
          role: 'Owner',
          status: 'online',
          active: true,
        },
        {
          name: 'Ada Lovelace',
          email: 'ada@valence.dev',
          role: 'Admin',
          status: 'online',
          active: true,
        },
        {
          name: 'Alan Turing',
          email: 'alan@valence.dev',
          role: 'Editor',
          status: 'away',
          active: true,
        },
        {
          name: 'Katherine Johnson',
          email: 'katherine@valence.dev',
          role: 'Viewer',
          active: false,
        },
      ]}
    />
  );
}
