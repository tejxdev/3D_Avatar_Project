import time
import os
import logging
import cv2
import mediapipe as mp
import numpy as np


# Global structure to expose pose landmarks to the Flask endpoint.
# Will be a dict with key 'landmarks' -> list of {index,x,y,z,visibility}
pose_landmarks = {'landmarks': []}


def run_camera():
    logging.basicConfig(level=logging.INFO, format='[%(levelname)s] %(message)s')
    show_window = os.environ.get('SHOW_CAMERA', '1') == '1'

    mp_pose = mp.solutions.pose
    mp_draw = mp.solutions.drawing_utils

    try:
        with mp_pose.Pose(min_detection_confidence=0.5, min_tracking_confidence=0.5) as pose:
            cap = cv2.VideoCapture(0)

            if not cap.isOpened():
                logging.warning('Camera device not available (cv2.VideoCapture failed). Exiting camera thread.')
                return

            while True:
                success, frame = cap.read()
                if not success:
                    time.sleep(0.05)
                    continue

                frame = cv2.flip(frame, 1)
                rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
                result = pose.process(rgb)

                # reset each frame
                pose_landmarks['landmarks'] = []

                if result.pose_landmarks:
                    for i, lm in enumerate(result.pose_landmarks.landmark):
                        pose_landmarks['landmarks'].append({
                            'index': i,
                            'x': float(lm.x),
                            'y': float(lm.y),
                            'z': float(lm.z),
                            'visibility': float(getattr(lm, 'visibility', 0.0))
                        })

                    # draw the pose on the frame for local debugging
                    try:
                        mp_draw.draw_landmarks(frame, result.pose_landmarks, mp_pose.POSE_CONNECTIONS)
                    except Exception:
                        logging.exception('Failed drawing landmarks')

                if show_window:
                    try:
                        cv2.imshow('Camera', frame)
                        if cv2.waitKey(1) & 0xFF == 27:
                            break
                    except Exception:
                        logging.exception('cv2.imshow failed; continuing without GUI display')
                        show_window = False

    except Exception:
        logging.exception('Unhandled exception in camera thread')
    finally:
        try:
            cap.release()
        except Exception:
            pass
        try:
            cv2.destroyAllWindows()
        except Exception:
            pass