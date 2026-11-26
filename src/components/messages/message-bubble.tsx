import { AppText } from '@/components/ui/app-text';
import { Message } from '@/hooks/agent/common/agent-context';
import { useT } from '@/i18n';
import { color, radius, space } from '@/theme';
import { StyleSheet, View } from 'react-native';

/** Removes model reasoning and raw tool-call markup from what the user sees. */
export function visibleContent(content: string): string {
  return content
    .replace(/<think>[\s\S]*?(<\/think>|$)/g, '')
    .replace(/<tool_call>[\s\S]*?(<\/tool_call>|$)/g, '')
    .trim();
}

/** Only user and assistant messages with visible text are shown. */
export function isDisplayable(message: Message): boolean {
  return (message.role === 'user' || message.role === 'assistant') && visibleContent(message.content).length > 0;
}

type MessageBubbleProps = {
  message: Message;
  streaming?: boolean;
};

export function MessageBubble({ message, streaming }: MessageBubbleProps) {
  const t = useT();
  const isUser = message.role === 'user';
  const text = visibleContent(message.content);
  if (!text) return null;

  return (
    <View
      accessible
      accessibilityLabel={`${isUser ? t.agent.you : t.agent.assistant}: ${text}`}
      style={[styles.bubble, isUser ? styles.user : styles.assistant, streaming && styles.streaming]}>
      <AppText variant="body">{text}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  bubble: {
    maxWidth: '85%',
    paddingHorizontal: space[3],
    paddingVertical: space[2],
    borderRadius: radius.md,
  },
  user: { alignSelf: 'flex-end', backgroundColor: color.surface.muted },
  assistant: {
    alignSelf: 'flex-start',
    backgroundColor: color.surface.default,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: color.border.subtle,
  },
  streaming: { opacity: 0.7 },
});
