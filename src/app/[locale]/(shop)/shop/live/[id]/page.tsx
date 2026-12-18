import ShopLiveRoom from '@/features/shop/components/shop-live-room'

export default async function ShopLivePage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  return <ShopLiveRoom key={id} roomId={id} />
}
