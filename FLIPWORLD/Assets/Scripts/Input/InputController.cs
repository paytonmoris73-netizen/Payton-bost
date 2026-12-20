using UnityEngine;

namespace FlipWorld.Player
{
    public class InputController : MonoBehaviour
    {
        public Vector2 MoveInput { get; private set; }
        public Vector2 LookInput { get; private set; }

        public bool JumpPressed { get; private set; }
        public bool JumpHeld { get; private set; }
        public bool DashPressed { get; private set; }

        public bool FlipToggle { get; private set; }
        public bool FlipUp { get; private set; }
        public bool FlipDown { get; private set; }
        public bool FlipLeft { get; private set; }
        public bool FlipRight { get; private set; }
        public bool FlipForward { get; private set; }
        public bool FlipBack { get; private set; }

        private MobileInputUI _mobileInput;

        private void Awake()
        {
            _mobileInput = FindFirstObjectByType<MobileInputUI>();
        }

        private void Update()
        {
            ResetFrameInputs();

            if (_mobileInput != null && _mobileInput.IsActive)
                ReadMobileInput();
            else
                ReadKeyboardInput();
        }

        private void ResetFrameInputs()
        {
            JumpPressed = false;
            DashPressed = false;
            FlipToggle = false;
            FlipUp = false;
            FlipDown = false;
            FlipLeft = false;
            FlipRight = false;
            FlipForward = false;
            FlipBack = false;
        }

        private void ReadKeyboardInput()
        {
            float h = Input.GetAxisRaw("Horizontal");
            float v = Input.GetAxisRaw("Vertical");
            MoveInput = new Vector2(h, v).normalized;

            float mouseX = Input.GetAxis("Mouse X");
            float mouseY = Input.GetAxis("Mouse Y");
            LookInput = new Vector2(mouseX, mouseY);

            JumpPressed = Input.GetKeyDown(KeyCode.Space);
            JumpHeld = Input.GetKey(KeyCode.Space);
            DashPressed = Input.GetKeyDown(KeyCode.LeftShift);

            FlipToggle = Input.GetKeyDown(KeyCode.F);
            FlipUp = Input.GetKeyDown(KeyCode.Alpha1);
            FlipDown = Input.GetKeyDown(KeyCode.Alpha2);
            FlipLeft = Input.GetKeyDown(KeyCode.Alpha3);
            FlipRight = Input.GetKeyDown(KeyCode.Alpha4);
            FlipForward = Input.GetKeyDown(KeyCode.Alpha5);
            FlipBack = Input.GetKeyDown(KeyCode.Alpha6);
        }

        private void ReadMobileInput()
        {
            MoveInput = _mobileInput.MoveInput;
            LookInput = _mobileInput.LookInput;
            JumpPressed = _mobileInput.JumpPressed;
            JumpHeld = _mobileInput.JumpHeld;
            DashPressed = _mobileInput.DashPressed;
            FlipToggle = _mobileInput.FlipPressed;
        }
    }
}
