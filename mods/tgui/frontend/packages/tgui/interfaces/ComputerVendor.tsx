import {
  Box,
  Button,
  LabeledList,
  NoticeBox,
  Section,
  Stack,
} from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type ComputerVendorData = {
  state: number;
  devtype: number;
  totalprice: number;
  currency?: string;
  hw_battery?: number;
  hw_disk?: number;
  hw_netcard?: number;
  hw_tesla?: number;
  hw_nanoprint?: number;
  hw_card?: number;
  hw_cpu?: number;
  hw_aislot?: number;
};

type OptionDef = {
  val: number;
  label: string;
  cost?: number;
};

type HardwareRow = {
  key: string;
  label: string;
  desc: string;
  current: number;
  options: OptionDef[];
};

export const ComputerVendor = () => {
  const { act, data } = useBackend<ComputerVendorData>();
  const {
    state = 0,
    devtype = 0,
    totalprice = 0,
    currency = 'T',
    hw_battery = 1,
    hw_disk = 1,
    hw_netcard = 0,
    hw_tesla = 0,
    hw_nanoprint = 0,
    hw_card = 0,
    hw_cpu = 1,
    hw_aislot = 0,
  } = data;

  const hardwareRows: HardwareRow[] = [
    {
      key: 'hw_battery',
      label: 'Battery',
      desc: 'Allows operation without external power. Upgraded/Advanced increase capacity.',
      current: hw_battery,
      options: [
        { val: 1, label: 'Standard' },
        { val: 2, label: 'Upgraded', cost: 199 },
        { val: 3, label: 'Advanced', cost: 499 },
      ],
    },
    {
      key: 'hw_disk',
      label: 'Hard Drive',
      desc: 'Stores files and programs. Larger drives use slightly more power.',
      current: hw_disk,
      options: [
        { val: 1, label: 'Standard' },
        { val: 2, label: 'Upgraded', cost: 99 },
        { val: 3, label: 'Advanced', cost: 299 },
      ],
    },
    {
      key: 'hw_netcard',
      label: 'Network Card',
      desc: 'Wirelessly connects to NTNet. Advanced reaches relays from further away.',
      current: hw_netcard,
      options: [
        { val: 0, label: 'None' },
        { val: 1, label: 'Standard', cost: 99 },
        { val: 2, label: 'Advanced', cost: 299 },
      ],
    },
    ...(devtype !== 2
      ? [
          {
            key: 'hw_cpu',
            label: 'Processor Unit',
            desc: 'Determines how many background programs can run simultaneously.',
            current: hw_cpu,
            options: [
              { val: 1, label: 'Standard' },
              { val: 2, label: 'Advanced', cost: 299 },
            ],
          },
        ]
      : []),
    {
      key: 'hw_tesla',
      label: 'Tesla Relay',
      desc: 'Wirelessly draws power from nearby APCs.',
      current: hw_tesla,
      options: [
        { val: 0, label: 'None' },
        { val: 1, label: 'Standard', cost: 399 },
      ],
    },
    {
      key: 'hw_nanoprint',
      label: 'Nano Printer',
      desc: 'Prints documents and recycles existing paper.',
      current: hw_nanoprint,
      options: [
        { val: 0, label: 'None' },
        { val: 1, label: 'Standard', cost: 99 },
      ],
    },
    {
      key: 'hw_card',
      label: 'Card Reader',
      desc: 'Adds a slot to read/write external RFID ID cards.',
      current: hw_card,
      options: [
        { val: 0, label: 'None' },
        { val: 1, label: 'Standard', cost: 199 },
      ],
    },
    {
      key: 'hw_aislot',
      label: 'Intellicard Slot',
      desc: 'Holds an intellicard with an active AI personality.',
      current: hw_aislot,
      options: [
        { val: 0, label: 'None' },
        { val: 1, label: 'Standard', cost: 499 },
      ],
    },
  ];

  const windowHeight =
    state === 1 ? 520 : state === 2 ? 275 : state === 3 ? 250 : 285;

  return (
    <Window width={520} height={windowHeight}>
      <Window.Content scrollable={state === 1}>
        <Stack fill vertical>
          <Stack.Item>
            <Section
              title="Computer Microfabricator"
              buttons={
                state > 0 && (
                  <Button
                    icon="undo"
                    color="bad"
                    content="Clear Order"
                    onClick={() => act('clean_order')}
                  />
                )
              }
            >
              <Box italic color="label">
                Your new computer device is just four steps away...
              </Box>
            </Section>
          </Stack.Item>

          {state === 0 && (
            <Stack.Item grow>
              <Section fill title="Step 1: Select Device Type">
                <Stack fill>
                  <Stack.Item grow>
                    <Button
                      fluid
                      height="100%"
                      onClick={() => act('pick_device', { device: 1 })}
                    >
                      <Stack vertical align="center" justify="center" fill>
                        <Stack.Item>
                          <Box bold fontSize="1.3em">
                            Laptop
                          </Box>
                        </Stack.Item>
                        <Stack.Item>
                          <Box color="gold" bold>
                            Base: {currency}99
                          </Box>
                        </Stack.Item>
                        <Stack.Item>
                          <Box
                            color="label"
                            style={{ whiteSpace: 'normal' }}
                            textAlign="center"
                          >
                            Full-featured portable computer with upgradable CPU.
                          </Box>
                        </Stack.Item>
                      </Stack>
                    </Button>
                  </Stack.Item>
                  <Stack.Item grow>
                    <Button
                      fluid
                      height="100%"
                      onClick={() => act('pick_device', { device: 2 })}
                    >
                      <Stack vertical align="center" justify="center" fill>
                        <Stack.Item>
                          <Box bold fontSize="1.3em">
                            Tablet
                          </Box>
                        </Stack.Item>
                        <Stack.Item>
                          <Box color="gold" bold>
                            Base: {currency}199
                          </Box>
                        </Stack.Item>
                        <Stack.Item>
                          <Box
                            color="label"
                            style={{ whiteSpace: 'normal' }}
                            textAlign="center"
                          >
                            Compact handheld microcomputer for mobile use.
                          </Box>
                        </Stack.Item>
                      </Stack>
                    </Button>
                  </Stack.Item>
                </Stack>
              </Section>
            </Stack.Item>
          )}

          {state === 1 && (
            <Stack.Item grow>
              <Section
                fill
                title={`Step 2: Configure ${devtype === 1 ? 'Laptop' : 'Tablet'}`}
                buttons={
                  <Stack align="center">
                    <Stack.Item>
                      <Box bold color="gold" mr={1}>
                        Total: {currency}
                        {totalprice}
                      </Box>
                    </Stack.Item>
                    <Stack.Item>
                      <Button
                        icon="check"
                        color="good"
                        content="Confirm Order"
                        onClick={() => act('confirm_order')}
                      />
                    </Stack.Item>
                  </Stack>
                }
              >
                <LabeledList>
                  {hardwareRows.map((row) => (
                    <LabeledList.Item key={row.key} label={row.label}>
                      <Stack align="center" justify="space-between">
                        <Stack.Item>
                          {row.options.map((opt) => (
                            <Button
                              key={opt.val}
                              selected={row.current === opt.val}
                              content={
                                opt.cost
                                  ? `${opt.label} (+${currency}${opt.cost})`
                                  : opt.label
                              }
                              tooltip={row.desc}
                              onClick={() => act(row.key, { val: opt.val })}
                            />
                          ))}
                        </Stack.Item>
                      </Stack>
                    </LabeledList.Item>
                  ))}
                </LabeledList>
              </Section>
            </Stack.Item>
          )}

          {state === 2 && (
            <Stack.Item grow>
              <Section fill title="Step 3: Payment">
                <NoticeBox info>
                  Your device is ready for fabrication. Please swipe your ID
                  card to complete the purchase.
                </NoticeBox>
                <LabeledList>
                  <LabeledList.Item label="Device">
                    {devtype === 1 ? 'Laptop' : 'Tablet'}
                  </LabeledList.Item>
                  <LabeledList.Item label="Total Price">
                    <Box bold color="gold">
                      {currency}
                      {totalprice}
                    </Box>
                  </LabeledList.Item>
                </LabeledList>
              </Section>
            </Stack.Item>
          )}

          {state === 3 && (
            <Stack.Item grow>
              <Section
                fill
                title="Step 4: Order Complete"
                buttons={
                  <Button
                    icon="plus"
                    color="good"
                    content="New Order"
                    onClick={() => act('clean_order')}
                  />
                }
              >
                <NoticeBox success>
                  Thank you for your purchase! Should you experience any issues
                  with your new device, contact technical support at
                  support@computerservice.nt.
                </NoticeBox>
              </Section>
            </Stack.Item>
          )}
        </Stack>
      </Window.Content>
    </Window>
  );
};
