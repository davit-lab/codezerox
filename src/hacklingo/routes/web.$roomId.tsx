import { createFileRoute, Link, notFound } from '@/hacklingo/router';
import { WebWorkbench } from '@/hacklingo/components/web-labs/WebWorkbench';
import { getWebRoom } from '@/hacklingo/data/web-rooms';

export const Route = createFileRoute('/web/$roomId')({
  loader: ({ params }) => {
    const room = getWebRoom(params.roomId);
    if (!room) throw notFound();
    return { name: room.name, category: room.category, story: room.story };
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: `${loaderData?.name ?? 'ვებ-ლაბი'} — ${loaderData?.category ?? 'ვებ-უსაფრთხოება'} | ჰაკლინგო` },
      { name: 'description', content: loaderData?.story ?? 'ინტერაქტიული ვებ-უსაფრთხოების ლაბი ქართულად.' },
      { property: 'og:title', content: `${loaderData?.name ?? 'ვებ-ლაბი'} — ჰაკლინგო` },
      { property: 'og:description', content: loaderData?.category ?? 'ვებ-უსაფრთხოების ლაბი' },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
    ],
  }),
  component: Room,
  notFoundComponent: () => <div className="card3d p-8 text-center"><h1 className="text-2xl">ოთახი ვერ მოიძებნა</h1><Link to="/web" className="btn3d btn-primary mt-4">ვებ-ლაბები</Link></div>,
});

function Room() {
  const { roomId } = Route.useParams();
  const room = getWebRoom(roomId)!;
  return <WebWorkbench key={room.id} room={room} />;
}
