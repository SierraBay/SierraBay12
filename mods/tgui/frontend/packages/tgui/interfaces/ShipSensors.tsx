import { useBackend } from '../backend';
import {
  Box,
  Button,
  Divider,
  LabeledList,
  NumberInput,
  ProgressBar,
  Section,
  Stack,
} from '../components';
import { Window } from '../layouts';
import { sanitizeText } from '../sanitize';

type KnownContact = {
  name: string;
  color: string;
  ref: string;
  bearing: string | number;
};

type UnknownContact = {
  name: string;
  progress: number;
  bearing: string | number;
  variability: string | number;
};

type LastScan = {
  name: string;
  location: string;
  data: string[];
};

type Data = {
  allowchange: boolean;
  viewing: boolean;
  muted: boolean;
  sound_off: boolean;
  status: string;
  range: string | number;
  max_range?: number;
  on: boolean;
  heat: number;
  critical_heat: number;
  unknown_contacts?: UnknownContact[];
  known_contacts?: KnownContact[];
  last_scan?: LastScan;
};

export const ShipSensors = (props, context) => {
  const { act, data } = useBackend<Data>(context);
  const {
    allowchange,
    viewing,
    muted,
    sound_off,
    status,
    range,
    max_range = 7,
    on,
    heat = 0,
    critical_heat = 50,
    unknown_contacts = [],
    known_contacts = [],
    last_scan,
  } = data;

  const hasContacts = known_contacts.length > 0 || unknown_contacts.length > 0;

  let tempStatusText = 'Temperature low.';
  let tempStatusColor = 'good';
  if (heat >= critical_heat * 0.75) {
    tempStatusText =
      'TEMPERATURE CRITICAL: Disable or reduce power immediately!';
    tempStatusColor = 'bad';
  } else if (heat >= critical_heat * 0.5) {
    tempStatusText = 'Sensor temperature high!';
    tempStatusColor = 'average';
  }

  return (
    <Window width={420} height={530}>
      <Window.Content scrollable>
        <Stack vertical fill>
          <Stack.Item>
            <Section title="Controls">
              <LabeledList>
                {Boolean(allowchange) && (
                  <>
                    <LabeledList.Item label="Power">
                      <Button
                        icon="power-off"
                        content={on ? 'On' : 'Off'}
                        selected={Boolean(on)}
                        disabled={status === 'MISSING'}
                        onClick={() => act('toggle')}
                      />
                    </LabeledList.Item>
                    <LabeledList.Item label="Range">
                      {status === 'MISSING' ? (
                        <Box color="label">N/A</Box>
                      ) : (
                        <NumberInput
                          value={Number(range) || 1}
                          minValue={1}
                          maxValue={Math.max(1, max_range)}
                          step={1}
                          width="50px"
                          onChange={(_, value) =>
                            act('range', { range: value })
                          }
                        />
                      )}
                    </LabeledList.Item>
                  </>
                )}
                <LabeledList.Item label="Sector map view">
                  <Button
                    icon="random"
                    content={viewing ? 'Engaged' : 'Disengaged'}
                    selected={Boolean(viewing)}
                    onClick={() => act('viewing')}
                  />
                </LabeledList.Item>
                <LabeledList.Item label="Contact readout">
                  <Button
                    icon={muted ? 'volume-off' : 'volume-up'}
                    content={muted ? 'Disabled' : 'Enabled'}
                    onClick={() => act('mute')}
                  />
                  {Boolean(allowchange) && (
                    <Button
                      icon="volume-off"
                      selected={Boolean(sound_off)}
                      tooltip="Toggle alert sound"
                      onClick={() => act('sound_off')}
                    />
                  )}
                </LabeledList.Item>
              </LabeledList>
            </Section>
          </Stack.Item>

          {Boolean(allowchange) && (
            <Stack.Item>
              <Section title="Status">
                <LabeledList>
                  <LabeledList.Item label="Status">{status}</LabeledList.Item>
                  <LabeledList.Item label="Temperature">
                    <Stack vertical>
                      <Stack.Item>
                        <ProgressBar
                          value={heat}
                          minValue={0}
                          maxValue={Math.max(1, critical_heat)}
                          ranges={{
                            good: [0, critical_heat * 0.5],
                            average: [
                              critical_heat * 0.5,
                              critical_heat * 0.75,
                            ],
                            bad: [critical_heat * 0.75, critical_heat],
                          }}
                        />
                      </Stack.Item>
                      <Stack.Item>
                        <Box color={tempStatusColor}>{tempStatusText}</Box>
                      </Stack.Item>
                    </Stack>
                  </LabeledList.Item>
                </LabeledList>
              </Section>
            </Stack.Item>
          )}

          <Stack.Item>
            <Section title="Contacts">
              {hasContacts ? (
                <Stack vertical>
                  {known_contacts.map((contact) => (
                    <Stack.Item key={contact.ref}>
                      <Stack align="center">
                        <Stack.Item>
                          <Button
                            icon="search"
                            content="Scan"
                            onClick={() => act('scan', { ref: contact.ref })}
                          />
                        </Stack.Item>
                        <Stack.Item>
                          <Box inline color={contact.color}>
                            {contact.name}
                          </Box>
                          {`, bearing ${contact.bearing}`}
                        </Stack.Item>
                      </Stack>
                    </Stack.Item>
                  ))}
                  {unknown_contacts.map((contact, idx) => (
                    <Stack.Item key={`${contact.name}-${idx}`}>
                      <Stack vertical>
                        <Stack.Item>
                          {`${contact.progress}% - ${contact.name}, bearing ${contact.bearing} +/- ${contact.variability}`}
                        </Stack.Item>
                        <Stack.Item>
                          <ProgressBar
                            value={contact.progress}
                            minValue={0}
                            maxValue={100}
                            color="good"
                          />
                        </Stack.Item>
                      </Stack>
                    </Stack.Item>
                  ))}
                </Stack>
              ) : (
                <Box color="label">None</Box>
              )}
            </Section>
          </Stack.Item>

          <Stack.Item>
            <Section
              title="Scan data"
              buttons={
                last_scan ? (
                  <Button
                    icon="print"
                    content="Print"
                    onClick={() => act('print')}
                  />
                ) : null
              }
            >
              {last_scan ? (
                <Stack vertical>
                  <Stack.Item>
                    <Box bold inline>
                      {last_scan.name}
                    </Box>
                    {` at ${last_scan.location}`}
                  </Stack.Item>
                  <Stack.Item>
                    {last_scan.data.map((entry, idx) => (
                      <Box key={idx}>
                        {idx > 0 && <Divider />}
                        <Box
                          dangerouslySetInnerHTML={{
                            __html: sanitizeText(entry),
                          }}
                        />
                      </Box>
                    ))}
                  </Stack.Item>
                </Stack>
              ) : (
                <Box color="label">N/A</Box>
              )}
            </Section>
          </Stack.Item>

          {status === 'MISSING' && (
            <Stack.Item>
              <Button
                fluid
                icon="cog"
                content="Link up with the sensor suite"
                onClick={() => act('link')}
              />
            </Stack.Item>
          )}
        </Stack>
      </Window.Content>
    </Window>
  );
};
