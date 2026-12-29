// Replace fetch only in the spawned CLI/server, never contact the live site.
global.fetch = async input => {
  const url = new URL(input)
  const query = url.searchParams.get('q')
  if (query === 'fail' || process.env.FAIL_BOARD) throw new Error('private fixture')
  if (query && query !== 'Test User') throw new Error('Unexpected query')
  return new Response('players:[{name:"Test User",steam_id:"fixture",rank:1}]')
}
