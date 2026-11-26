import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Card, Divider } from '@/components/ui/card';
import { IconButton } from '@/components/ui/icon-button';
import { InlineBanner } from '@/components/ui/inline-banner';
import { Screen } from '@/components/ui/screen';
import { TRANSCRIPT_TARGET_MS, WHISPER_BENCH_MODELS } from '@/config/app-config';
import { useLanguageSetting } from '@/hooks/use-language-setting';
import { useMicrophoneRecording } from '@/hooks/use-microphone-recording';
import { Messages, useT } from '@/i18n';
import { space } from '@/theme';
import { BenchClip, deleteClip, listClips, pcmDurationMs, saveClip } from '@/utils/whisper/bench-clips';
import { BenchModelResult, BenchProgress, runWhisperBench, summarizeBench } from '@/utils/whisper/run-bench';
import { Redirect } from 'expo-router';
import { useState } from 'react';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';
import { TextInput } from 'react-native-paper';

/** Dev-only: compares Whisper models on the same saved recordings (time + WER). */
export default function WhisperBenchRoute() {
  if (!__DEV__) return <Redirect href="/" />;
  return <WhisperBench />;
}

function progressLabel(p: BenchProgress, clipCount: number, t: Messages): string {
  const b = t.whisperBench;
  if (p.stage === 'download') return b.progressDownload(p.model, p.percent);
  if (p.stage === 'init') return b.progressInit(p.model);
  return b.progressClip(p.model, p.clipIndex + 1, clipCount);
}

function formatWer(wer: number | null): string {
  return wer === null ? '–' : `${Math.round(wer * 100)} %`;
}

function WhisperBench() {
  const t = useT();
  const b = t.whisperBench;
  const { language } = useLanguageSetting();

  const [clips, setClips] = useState<BenchClip[]>(() => listClips());
  const [pending, setPending] = useState<ArrayBuffer | null>(null);
  const [reference, setReference] = useState('');
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState<BenchProgress | null>(null);
  const [results, setResults] = useState<BenchModelResult[]>([]);
  const [error, setError] = useState<string | null>(null);

  const [startRecording, stopRecording, isRecording] = useMicrophoneRecording((audio) => {
    if (audio) setPending(audio);
  });

  function save() {
    if (!pending) return;
    const clip = saveClip(pending, reference, language);
    setClips((current) => [...current, clip]);
    setPending(null);
    setReference('');
    AccessibilityInfo.announceForAccessibility(b.saved);
  }

  function remove(id: string) {
    deleteClip(id);
    setClips((current) => current.filter((c) => c.id !== id));
  }

  async function run() {
    setRunning(true);
    setError(null);
    setResults([]);
    try {
      await runWhisperBench(WHISPER_BENCH_MODELS, clips, setProgress, (result) =>
        setResults((current) => [...current, result]),
      );
      AccessibilityInfo.announceForAccessibility(b.done);
    } catch (err: any) {
      console.error('[bench] failed:', err);
      setError(b.failed(err?.message ?? String(err)));
    } finally {
      setRunning(false);
      setProgress(null);
    }
  }

  const clipById = new Map(clips.map((c) => [c.id, c]));

  return (
    <Screen scroll withTabBar={false}>
      <View style={styles.stack}>
        <Card>
          <View style={styles.stack}>
            <AppText variant="heading" accessibilityRole="header">
              {b.recordTitle}
            </AppText>
            <AppText tone="secondary">{b.recordHint}</AppText>
            <Button
              variant="secondary"
              icon={isRecording ? 'stop' : 'microphone'}
              label={isRecording ? b.stop : b.record}
              onPress={isRecording ? stopRecording : startRecording}
              disabled={running}
            />
            {isRecording && <AppText tone="secondary">{b.recording}</AppText>}
            {pending && (
              <>
                <AppText tone="secondary">{b.recorded((pcmDurationMs(pending) / 1000).toFixed(1))}</AppText>
                <TextInput mode="outlined" label={b.reference} value={reference} onChangeText={setReference} multiline />
                <Button variant="secondary" icon="content-save" label={b.save} onPress={save} />
              </>
            )}
          </View>
        </Card>

        <Card>
          <View style={styles.stack}>
            <AppText variant="heading" accessibilityRole="header">
              {b.clipsTitle(clips.length)}
            </AppText>
            {clips.length === 0 && <AppText tone="secondary">{b.noClips}</AppText>}
            {clips.map((clip, i) => (
              <View key={clip.id}>
                {i > 0 && <Divider />}
                <View style={styles.row}>
                  <View style={styles.rowText}>
                    <AppText tone={clip.reference ? 'primary' : 'tertiary'}>{clip.reference || b.noReference}</AppText>
                    <AppText variant="caption" tone="secondary">
                      {`${clip.language} · ${(clip.durationMs / 1000).toFixed(1)} s`}
                    </AppText>
                  </View>
                  <IconButton
                    icon="delete-outline"
                    accessibilityLabel={b.deleteClip(clip.reference || clip.id)}
                    onPress={() => remove(clip.id)}
                    disabled={running}
                  />
                </View>
              </View>
            ))}
          </View>
        </Card>

        <Button
          icon="play"
          label={running ? b.running : b.run}
          onPress={run}
          loading={running}
          disabled={clips.length === 0 || isRecording}
        />
        {progress && (
          <AppText tone="secondary" accessibilityLiveRegion="polite">
            {progressLabel(progress, clips.length, t)}
          </AppText>
        )}
        {error && <InlineBanner tone="danger" message={error} />}

        {results.length > 0 && (
          <AppText variant="title" accessibilityRole="header">
            {b.resultsTitle}
          </AppText>
        )}
        {results.map((result) => {
          const summary = summarizeBench(result);
          return (
            <Card key={result.model}>
              <View style={styles.stack}>
                <AppText variant="heading" accessibilityRole="header">
                  {result.model}
                </AppText>
                <AppText>{b.initMs(result.initMs)}</AppText>
                <AppText>{b.meanMs(summary.meanMs)}</AppText>
                <AppText>{b.meanWer(formatWer(summary.meanWer))}</AppText>
                <AppText>{b.underTarget(summary.underTarget, summary.count, TRANSCRIPT_TARGET_MS / 1000)}</AppText>
                {result.rows.map((row) => (
                  <View key={row.clipId} style={styles.result}>
                    <Divider />
                    <AppText variant="caption" tone="secondary">
                      {clipById.get(row.clipId)?.reference || b.noReference}
                    </AppText>
                    <AppText>{row.transcript}</AppText>
                    <AppText variant="caption" tone="secondary">
                      {b.rowStats(row.ms, formatWer(row.wer))}
                    </AppText>
                  </View>
                ))}
              </View>
            </Card>
          );
        })}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stack: { gap: space[3] },
  row: { flexDirection: 'row', alignItems: 'center', gap: space[2], paddingVertical: space[2] },
  rowText: { flex: 1, gap: space[1] },
  result: { gap: space[1] },
});
