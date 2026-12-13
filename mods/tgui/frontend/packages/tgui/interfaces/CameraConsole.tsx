import { sortBy } from 'common/collections';
import { Component, useState } from 'react';
import {
  Button,
  ByondUi,
  Dropdown,
  Input,
  NoticeBox,
  Section,
  Stack,
} from 'tgui-core/components';
import { BooleanLike, classes } from 'tgui-core/react';
import { createSearch } from 'tgui-core/string';

import { useBackend } from '../backend';
import { NTOSData, NtosWindow } from '../layouts/NtosWindow';
import { Window } from '../layouts/Window';

type Camera = {
  name: string;
  ref: string;
};

type Network = {
  tag: string;
  has_access: BooleanLike;
};

type Data = NTOSData & {
  activeCamera: (Camera & { status: BooleanLike }) | null;
  cameras: Camera[];
  can_spy: BooleanLike;
  mapRef: string;
  networks?: Network[];
  current_network?: string | null;
};

/**
 * Returns previous and next camera refs relative to the currently
 * active camera.
 */
export const prevNextCamera = (
  cameras: Camera[],
  activeCamera: (Camera & { status: BooleanLike }) | null,
) => {
  if (!activeCamera || cameras.length < 2) {
    return [];
  }

  const index = cameras.findIndex((camera) => camera.ref === activeCamera.ref);

  switch (index) {
    case -1:
      return [cameras[cameras.length - 1].ref, cameras[0].ref];

    case 0:
      if (cameras.length === 2) {
        return [cameras[1].ref, cameras[1].ref];
      }
      return [cameras[cameras.length - 1].ref, cameras[index + 1].ref];

    case cameras.length - 1:
      if (cameras.length === 2) {
        return [cameras[0].ref, cameras[0].ref];
      }
      return [cameras[index - 1].ref, cameras[0].ref];

    default:
      return [cameras[index - 1].ref, cameras[index + 1].ref];
  }
};

/**
 * Camera selector.
 *
 * Filters cameras, applies search terms and sorts them alphabetically.
 */
export const selectCameras = (cameras: Camera[], searchText = ''): Camera[] => {
  const matchesSearch = createSearch(
    searchText,
    (camera: Camera) => camera.name,
  );
  return sortBy(
    cameras.filter((camera) => camera.name && matchesSearch(camera)),
    (camera) => camera.name,
  );
};

class MapSync extends Component<{ mapRef: string; onReady: () => void }> {
  timerId: ReturnType<typeof setTimeout> | null = null;

  scheduleRefresh() {
    if (this.timerId) {
      clearTimeout(this.timerId);
    }
    this.timerId = setTimeout(() => {
      this.timerId = null;
      this.props.onReady();
    }, 100);
  }

  componentDidMount() {
    if (this.props.mapRef) {
      this.scheduleRefresh();
    }
  }

  componentDidUpdate(prevProps) {
    if (this.props.mapRef && this.props.mapRef !== prevProps.mapRef) {
      this.scheduleRefresh();
    }
  }

  componentWillUnmount() {
    if (this.timerId) {
      clearTimeout(this.timerId);
      this.timerId = null;
    }
  }

  render() {
    return null;
  }
}

export const CameraConsole = () => {
  const { data } = useBackend<Data>();
  const CameraWindow = data.PC_activeprogram ? NtosWindow : Window;

  return (
    <CameraWindow width={850} height={708}>
      <CameraWindow.Content>
        <CameraContent />
      </CameraWindow.Content>
    </CameraWindow>
  );
};

export const CameraContent = () => {
  const { act, data } = useBackend<Data>();
  const [searchText, setSearchText] = useState('');

  return (
    <Stack fill>
      <MapSync mapRef={data.mapRef} onReady={() => act('refresh_map')} />
      <Stack.Item grow basis={0} minWidth="200px">
        <CameraSelector searchText={searchText} setSearchText={setSearchText} />
      </Stack.Item>
      <Stack.Item grow={3} basis={0}>
        <CameraControls searchText={searchText} />
      </Stack.Item>
    </Stack>
  );
};

const CameraSelector = (props: {
  searchText: string;
  setSearchText: (value: string) => void;
}) => {
  const { act, data } = useBackend<Data>();
  const { searchText, setSearchText } = props;
  const { activeCamera, networks = [], current_network } = data;
  const cameras = selectCameras(data.cameras || [], searchText);

  return (
    <Stack fill vertical>
      {Boolean(networks.length) && (
        <Stack.Item>
          <Dropdown
            width="100%"
            displayText={current_network || 'Select a network'}
            selected={current_network || undefined}
            options={networks.map((network) => ({
              displayText: network.has_access
                ? network.tag
                : `${network.tag} (Locked)`,
              value: network.tag,
            }))}
            onSelected={(network) => act('switch_network', { network })}
          />
        </Stack.Item>
      )}
      <Stack.Item>
        <Input
          autoFocus
          fluid
          mt={networks.length ? 0 : 1}
          placeholder="Search for a camera"
          onInput={(e, value) => setSearchText(value)}
          onChange={(e, value) => setSearchText(value)}
          value={searchText}
        />
      </Stack.Item>
      <Stack.Item grow>
        <Section fill scrollable>
          {cameras.map((camera) => (
            // We're not using the Button component here because performance
            // would be absolutely abysmal (50+ ms for each re-render).
            <div
              key={camera.ref}
              title={camera.name}
              className={classes([
                'Button',
                'Button--fluid',
                'Button--color--transparent',
                'Button--ellipsis',
                activeCamera?.ref === camera.ref
                  ? 'Button--selected'
                  : 'candystripe',
              ])}
              onClick={() =>
                act('switch_camera', {
                  camera: camera.ref,
                })
              }
            >
              {camera.name}
            </div>
          ))}
        </Section>
      </Stack.Item>
    </Stack>
  );
};

const CameraControls = (props: { searchText: string }) => {
  const { act, data } = useBackend<Data>();
  const { activeCamera, can_spy, mapRef } = data;
  const { searchText } = props;

  const cameras = selectCameras(data.cameras || [], searchText);

  const [prevCamera, nextCamera] = prevNextCamera(cameras, activeCamera);

  return (
    <Section fill>
      <Stack fill vertical>
        <Stack.Item>
          <Stack fill>
            <Stack.Item grow>
              {activeCamera?.status ? (
                <NoticeBox info>{activeCamera.name}</NoticeBox>
              ) : (
                <NoticeBox danger>No input signal</NoticeBox>
              )}
            </Stack.Item>

            {Boolean(can_spy) && (
              <Stack.Item>
                <Button
                  icon="magnifying-glass"
                  tooltip="Track Person"
                  onClick={() => act('start_tracking')}
                />
              </Stack.Item>
            )}

            <Stack.Item>
              <Button
                icon="chevron-left"
                disabled={!prevCamera}
                onClick={() =>
                  act('switch_camera', {
                    camera: prevCamera,
                  })
                }
              />
            </Stack.Item>

            <Stack.Item>
              <Button
                icon="chevron-right"
                disabled={!nextCamera}
                onClick={() =>
                  act('switch_camera', {
                    camera: nextCamera,
                  })
                }
              />
            </Stack.Item>
          </Stack>
        </Stack.Item>
        <Stack.Item grow style={{ backgroundColor: '#000000' }}>
          {Boolean(mapRef) && (
            <ByondUi
              height="100%"
              width="100%"
              params={{
                id: mapRef,
                type: 'map',
                'zoom-mode': 'normal',
              }}
            />
          )}
        </Stack.Item>
      </Stack>
    </Section>
  );
};
