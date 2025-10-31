import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { useAppConfig } from '@/components/AppProvider';

interface SortFilterBarProps {
  className?: string;
}

export function SortFilterBar({ className = '' }: SortFilterBarProps) {
  const { config, updateConfig } = useAppConfig();

  return (
    <Card className={`glass border-white/10 ${className}`}>
      <CardContent className="p-4 flex items-center justify-between gap-4">
        <div className="font-semibold text-sm">Sort & Filter</div>
        <div className="flex items-center gap-3">
          <Label htmlFor="sort-weighted" className="text-sm text-muted-foreground">
            Sort by trusted votes
          </Label>
          <Switch
            id="sort-weighted"
            checked={!!config.sortByWeightedVotes}
            onCheckedChange={(val) => updateConfig('sortByWeightedVotes', Boolean(val))}
          />
        </div>
      </CardContent>
    </Card>
  );
}
