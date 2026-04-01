import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Server, Cpu, HardDrive, Zap, Monitor, Network, Database, MemoryStick } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

export function SystemSpecs() {
  const { t } = useLanguage();
  
  const specs = [
    { icon: <Monitor className="h-4 w-4" />, label: "OS", value: "Windows 11" },
    { icon: <Cpu className="h-4 w-4" />, label: "CPU", value: "MH4 Processor" },
    { icon: <MemoryStick className="h-4 w-4" />, label: "RAM", value: "8 GB DDR4" },
    { icon: <HardDrive className="h-4 w-4" />, label: "SSD", value: "512 GB NVMe" },
    { icon: <HardDrive className="h-4 w-4" />, label: "HDD", value: "512 GB SATA" },
    { icon: <Zap className="h-4 w-4" />, label: "Power Supply", value: "5000W" },
    { icon: <Network className="h-4 w-4" />, label: "Network", value: "10 Gbps Fiber" },
    { icon: <Database className="h-4 w-4" />, label: "Status", value: "Online / Active" },
  ];

  return (
    <Card className="mt-6 border-primary/20 bg-gradient-to-br from-background to-muted/50">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-lg">
          <Server className="h-5 w-5 text-primary" />
          {t('systemInfo') || 'Computer Online Status'}
          <div className="ml-2 h-2 w-2 rounded-full bg-green-500 animate-pulse" />
        </CardTitle>
        <CardDescription>
          {t('systemInfoDesc') || 'Live server specifications and capacity.'}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {specs.map((spec, idx) => (
            <div key={idx} className="flex flex-col p-3 bg-background rounded-lg border shadow-sm">
              <div className="flex items-center gap-2 text-muted-foreground mb-1">
                {spec.icon}
                <span className="text-xs font-medium uppercase tracking-wider">{spec.label}</span>
              </div>
              <div className="font-semibold text-sm">{spec.value}</div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
