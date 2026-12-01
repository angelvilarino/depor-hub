import { fireEvent, render } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import TabsLayout, { SettingsHeaderAction } from '../../app/(tabs)/_layout';

const mockPush = jest.fn();
let mockTabsOptions: Record<string, unknown> = {};

jest.mock('expo-router', () => {
  const Tabs = ({
    children,
    screenOptions,
  }: {
    children: React.ReactNode;
    screenOptions: Record<string, unknown>;
  }) => {
    mockTabsOptions = screenOptions;
    return children;
  };
  const TabScreen = () => null;
  TabScreen.displayName = 'TabScreen';
  Tabs.Screen = TabScreen;
  return {
    Tabs,
    router: { push: (...args: unknown[]) => mockPush(...args) },
  };
});

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => (key === 'settings.title' ? 'Ajustes' : key),
  }),
}));

jest.mock('@/theme/useTheme', () => {
  const { lightColors } = jest.requireActual('@/theme/tokens');
  return { useTheme: () => ({ colors: lightColors }) };
});

describe('settings header action', () => {
  beforeEach(() => {
    mockPush.mockReset();
    mockTabsOptions = {};
  });

  it('uses a neutral and accessible 44pt icon button', async () => {
    const { getByTestId } = await render(<SettingsHeaderAction />);

    const button = getByTestId('settings-header-button');
    expect(button.props.accessibilityRole).toBe('button');
    expect(button.props.accessibilityLabel).toBe('Ajustes');
    expect(StyleSheet.flatten(button.props.style)).toEqual(
      expect.objectContaining({
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: 'transparent',
      }),
    );
    fireEvent.press(button);
    expect(mockPush).toHaveBeenCalledWith('/settings');
  });

  it('leaves a single settings action on the right and none on the left', async () => {
    await render(<TabsLayout />);

    const headerLeft = mockTabsOptions.headerLeft as () => null;
    const headerRight = mockTabsOptions.headerRight as () => React.ReactElement;
    expect(headerLeft()).toBeNull();

    const { getAllByTestId } = await render(headerRight());
    expect(getAllByTestId('settings-header-button')).toHaveLength(1);
  });
});
