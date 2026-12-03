interface TeaserBlok {
  headline?: string;
}

export default function Teaser({ blok }: { blok: TeaserBlok }) {
  return (
    <div className="teaser">
      <h2>{blok.headline}</h2>
    </div>
  );
}
