import dictionary from "../../data/master_dictionary.json";
import snapshot from "../../data/meta_latest.json";
import Hub from "./hub";

export default function Page() {
  const originalSources = new Map(snapshot.sources.flatMap(source => source.upstream_url ?
    [[source.url, source.upstream_url]] : []));
  const catalog = Object.fromEntries(["heroes", "items", "spells"].map((group) => [
    group, Object.fromEntries(dictionary[group].map(({ id, name_vi }) => [id, name_vi])),
  ]));
  const heroes = snapshot.heroes.map(({ field_evidence, evidence, ...hero }) => ({
    ...hero,
    links: Object.fromEntries(Object.entries(field_evidence).map(([field, quotes]) => [
      field, [...new Set(quotes.map(({ source_url }) => originalSources.get(source_url) ?? source_url))],
    ])),
  }));
  return <Hub catalog={catalog} heroes={heroes} trending={snapshot.trending} updatedAt={snapshot.updated_at} tournaments={snapshot.esports_tournaments ?? []} />;
}
