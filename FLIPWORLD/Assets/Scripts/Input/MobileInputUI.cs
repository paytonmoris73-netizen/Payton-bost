using UnityEngine;
using UnityEngine.EventSystems;

namespace FlipWorld.Player
{
    public class MobileInputUI : MonoBehaviour
    {
        [Header("Joystick")]
        [SerializeField] private RectTransform joystickArea;
        [SerializeField] private RectTransform joystickKnob;
        [SerializeField] private float joystickRange = 80f;
        [SerializeField] private float joystickDeadzone = 0.15f;

        [Header("Camera")]
        [SerializeField] private RectTransform cameraSwipeArea;
        [SerializeField] private float cameraSensitivity = 0.3f;

        public Vector2 MoveInput { get; private set; }
        public Vector2 LookInput { get; private set; }
        public bool JumpPressed { get; private set; }
        public bool JumpHeld { get; private set; }
        public bool DashPressed { get; private set; }
        public bool FlipPressed { get; private set; }
        public bool IsActive { get; private set; }

        private int _joystickFingerId = -1;
        private int _cameraFingerId = -1;
        private Vector2 _joystickOrigin;
        private Vector2 _lastCameraPos;

        private void Start()
        {
            IsActive = Application.isMobilePlatform ||
                        SystemInfo.deviceType == DeviceType.Handheld;

            if (!IsActive) gameObject.SetActive(false);
        }

        private void Update()
        {
            JumpPressed = false;
            DashPressed = false;
            FlipPressed = false;
            LookInput = Vector2.zero;

            int touchCount = Input.touchCount;
            for (int i = 0; i < touchCount; i++)
            {
                Touch touch = Input.GetTouch(i);
                ProcessTouch(touch);
            }

            if (_joystickFingerId == -1)
            {
                MoveInput = Vector2.zero;
                if (joystickKnob != null)
                    joystickKnob.anchoredPosition = Vector2.zero;
            }
        }

        private void ProcessTouch(Touch touch)
        {
            switch (touch.phase)
            {
                case TouchPhase.Began:
                    HandleTouchBegan(touch);
                    break;
                case TouchPhase.Moved:
                case TouchPhase.Stationary:
                    HandleTouchMoved(touch);
                    break;
                case TouchPhase.Ended:
                case TouchPhase.Canceled:
                    HandleTouchEnded(touch);
                    break;
            }
        }

        private void HandleTouchBegan(Touch touch)
        {
            bool leftHalf = touch.position.x < Screen.width * 0.4f;

            if (leftHalf && _joystickFingerId == -1)
            {
                _joystickFingerId = touch.fingerId;
                _joystickOrigin = touch.position;
                if (joystickArea != null)
                    joystickArea.position = touch.position;
            }
            else if (!leftHalf && _cameraFingerId == -1)
            {
                _cameraFingerId = touch.fingerId;
                _lastCameraPos = touch.position;
            }
        }

        private void HandleTouchMoved(Touch touch)
        {
            if (touch.fingerId == _joystickFingerId)
            {
                Vector2 delta = touch.position - _joystickOrigin;
                float magnitude = delta.magnitude;

                if (magnitude > joystickRange)
                    delta = delta.normalized * joystickRange;

                MoveInput = magnitude > joystickRange * joystickDeadzone
                    ? delta / joystickRange
                    : Vector2.zero;

                if (joystickKnob != null)
                    joystickKnob.anchoredPosition = delta;
            }
            else if (touch.fingerId == _cameraFingerId)
            {
                Vector2 delta = touch.position - _lastCameraPos;
                LookInput = delta * cameraSensitivity;
                _lastCameraPos = touch.position;
            }
        }

        private void HandleTouchEnded(Touch touch)
        {
            if (touch.fingerId == _joystickFingerId)
            {
                _joystickFingerId = -1;
                MoveInput = Vector2.zero;
            }
            else if (touch.fingerId == _cameraFingerId)
            {
                _cameraFingerId = -1;
                LookInput = Vector2.zero;
            }
        }

        public void OnJumpButton() { JumpPressed = true; JumpHeld = true; }
        public void OnJumpButtonUp() { JumpHeld = false; }
        public void OnDashButton() { DashPressed = true; }
        public void OnFlipButton() { FlipPressed = true; }
    }
}
