import Link from 'next/link';
import type { MenuProps } from 'antd';
import { FolderClosed, QrCode } from 'lucide-react';

export const adminMenuItems: MenuProps['items'] = [
  {
    key: 'projects',
    icon: <FolderClosed size={18} />,
    label: <Link href="/projects">Projects</Link>,
  },
  {
    key: 'scanners',
    icon: <QrCode size={18} />,
    label: <Link href="/scanners">Scanners</Link>,
  },
];
