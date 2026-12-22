import React from 'react';
import { Text, View } from 'react-native';
import { AlertOctagon } from 'lucide-react-native';
import { AppButton } from '@/components/ui/AppButton';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected rendering error occurred.',
    };
  }

  componentDidCatch(error: Error): void {
    // Hook for Crashlytics / Sentry integration in production builds
    console.error('[SpendFlow ErrorBoundary]', error);
  }

  handleReset = () => {
    this.setState({ hasError: false, message: '' });
  };

  render() {
    if (this.state.hasError) {
      return (
        <View
          style={{
            flex: 1,
            alignItems: 'center',
            justifyContent: 'center',
            padding: 28,
            backgroundColor: '#091116',
          }}
        >
          <View
            style={{
              width: 64,
              height: 64,
              borderRadius: 20,
              backgroundColor: 'rgba(239,68,68,0.18)',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 16,
            }}
          >
            <AlertOctagon size={32} color="#F87171" />
          </View>
          <Text
            style={{
              fontSize: 20,
              fontWeight: '800',
              color: '#F8FAFC',
              marginBottom: 8,
              textAlign: 'center',
            }}
          >
            Something went wrong
          </Text>
          <Text
            style={{
              fontSize: 14,
              color: '#94A3B8',
              textAlign: 'center',
              marginBottom: 22,
              lineHeight: 20,
            }}
          >
            {this.state.message}
          </Text>
          <AppButton label="Reload SpendFlow" onPress={this.handleReset} />
        </View>
      );
    }

    return this.props.children;
  }
}
