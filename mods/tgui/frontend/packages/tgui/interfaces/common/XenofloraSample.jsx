import { LabeledList } from '../../components';

export const XenofloraSample = ({ sample, planet }) => (
  <LabeledList>
    {!!planet && <LabeledList.Item label="Planet">{planet}</LabeledList.Item>}
    <LabeledList.Item label="Species">{sample.species}</LabeledList.Item>
    <LabeledList.Item label="Collection Site">
      {sample.terrain} ({sample.coordinates})
    </LabeledList.Item>
    {!!sample.growth_form && (
      <>
        <LabeledList.Item label="Growth Form">
          {sample.growth_form}
        </LabeledList.Item>
        <LabeledList.Item label="Endurance">
          {sample.endurance}
        </LabeledList.Item>
        <LabeledList.Item label="Bioluminescence">
          {sample.bioluminescent ? 'Present' : 'Absent'}
        </LabeledList.Item>
      </>
    )}
  </LabeledList>
);
