import React, { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { c, font } from '@/theme/tokens';
import type { Member, Request } from '@/mock/data';
import { Button } from '@/ui/primitives';
import { NoteField } from '@/ui/Field';
import { Sheet, SheetTitle } from '@/ui/Overlays';

// A plan change the member asked for. The trainer can edit the plan, or decline. A decline always carries a message, so the member knows why.
export function RequestSheet({ req, mode, m, onClose, onEdit, onDeclined }: { req: Request | null; mode: 'view' | 'decline'; m: Member; onClose: () => void; onEdit: (r: Request) => void; onDeclined: (r: Request, message: string) => void }) {
  const [declining, setDeclining] = useState(mode === 'decline');
  const [msg, setMsg] = useState('');
  useEffect(() => { setDeclining(mode === 'decline'); setMsg(''); }, [req, mode]);
  const first = m.name.split(' ')[0];
  return (
    <Sheet visible={!!req} onClose={onClose}>
      {req ? (
        <>
          <SheetTitle title={req.tag + ' change asked'} sub={first + ' asked ' + req.time + ' ago'} onClose={onClose} />
          <View style={{ paddingHorizontal: 16, gap: 12, paddingBottom: 12 }}>
            <View style={{ borderRadius: 18, backgroundColor: c.surface2, padding: 14, gap: 6 }}>
              <Text style={{ fontFamily: font.geist400, fontSize: 16, lineHeight: 24, color: c.ink }}>{'“' + req.quote + '”'}</Text>
              <Text style={{ fontFamily: font.geist500, fontSize: 13, lineHeight: 19, color: c.muted }}>{req.from + ' to ' + req.to}</Text>
            </View>
            {declining ? (
              <>
                <NoteField value={msg} onChangeText={setMsg} placeholder={'Tell ' + first + ' why, and what to do instead'} accessibilityLabel={'Message to ' + first} minHeight={104} />
                <Button label={'Send and decline'} kind="white" height={52} disabled={!msg.trim()} onPress={() => onDeclined(req, msg.trim())} />
                <Button label="Back" kind="dark" height={52} onPress={() => setDeclining(false)} />
              </>
            ) : (
              <>
                <Button label="Edit plan" kind="white" height={52} onPress={() => { onClose(); onEdit(req); }} />
                <Button label="Decline with a message" kind="dark" height={52} onPress={() => setDeclining(true)} />
              </>
            )}
          </View>
        </>
      ) : null}
    </Sheet>
  );
}
