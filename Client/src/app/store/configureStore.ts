import { combineReducers, configureStore, UnknownAction } from "@reduxjs/toolkit";
import { TypedUseSelectorHook, useDispatch, useSelector } from "react-redux";
import { careerEventSlice } from "../../features/careerEvents/careerEventSlice";
import { schoolSlice } from "../../features/school/schoolSlice";
import { accountSlice } from "../../features/account/accountSlice";
import { speakerSlice } from "../../features/speaker/speakerSlice";
import { careerSlice } from "../../features/careers/careerSlice";
import { studentSlice } from "../../features/student/studentSlice";
import { classroomSlice } from "../../features/classroom/classroomSlice";
import { surveySlice } from "../../features/survey/surveySlice";
import { userSlice } from "../../features/account/userSlice";
import { speakerPickerSlice } from "../../features/speaker/speakerPickerSlice";
import { classroomPickerSlice } from "../../features/classroom/classroomPickerSlice";
import { licenseSlice } from "../../features/licensing/licenseSlice";
import { careerEventPickerSlice } from "../../features/careerEvents/careerEventPickerSlice";
import { schoolPickerSlice } from "../../features/school/schoolPickerSlice";

const appReducer = combineReducers({
    careerEvents: careerEventSlice.reducer,
    careerEventPicker: careerEventPickerSlice.reducer,
    schools: schoolSlice.reducer,
    schoolPicker: schoolPickerSlice.reducer,
    classrooms: classroomSlice.reducer,
    classroomPicker: classroomPickerSlice.reducer,
    students: studentSlice.reducer,
    surveys: surveySlice.reducer,
    speakers: speakerSlice.reducer,
    speakerPicker: speakerPickerSlice.reducer,
    careers: careerSlice.reducer,
    account: accountSlice.reducer,
    user: userSlice.reducer,
    licenses: licenseSlice.reducer
})

const rootReducer = (
    state: ReturnType<typeof appReducer> | undefined,
    action: UnknownAction
) => {
    if (accountSlice.actions.signOut.match(action)) {
        state = undefined
    }

    return appReducer(state, action)
}

export const store = configureStore({
    reducer: rootReducer
})

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch

export const useAppDispatch = () => useDispatch<AppDispatch>()
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector