interface FeatureBlok {
  name?: string;
}

export default function Feature({ blok }: { blok: FeatureBlok }) {
  return (
    <div className="feature">
      <span>{blok.name}</span>
    </div>
  );
}
