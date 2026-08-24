interface Props {
  online: boolean;
  onLabel: string;
  offLabel: string;
  size?: 'sm' | 'md';
}

export default function StatusBadge({ online, onLabel, offLabel, size = 'md' }: Props) {
  const textSize = size === 'sm' ? 'text-xs' : 'text-sm';
  return (
    <span className={`inline-flex items-center gap-1.5 font-medium ${textSize} ${online ? 'text-[#2E7D32]' : 'text-[#795548]'}`}>
      <span className="relative flex h-2 w-2">
        {online && (
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#66BB6A] opacity-75" />
        )}
        <span className={`relative inline-flex h-2 w-2 rounded-full ${online ? 'bg-[#2E7D32]' : 'bg-[#795548]/60'}`} />
      </span>
      {online ? onLabel : offLabel}
    </span>
  );
}
