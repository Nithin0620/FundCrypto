import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useActiveWallet } from 'thirdweb/react';
import toast from 'react-hot-toast';

import { useStateContext } from '../context';
import { money } from '../assets';
import CustomButton from '../components/CustomButton';
import FormField from '../components/FormField';
import Loader from '../components/Loader';
import { checkIfImage } from '../utils';

const TOS_MESSAGE =
  'I agree to FundCrypto\'s terms: campaigns must be legitimate and funds used as described. Wallet: ';

const CreateCampaign = () => {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [tosChecked, setTosChecked] = useState(false);
  const [tosSigned, setTosSigned] = useState(false);
  const [isSigning, setIsSigning] = useState(false);

  const { createCampaign, address } = useStateContext();
  const wallet = useActiveWallet();

  const [form, setForm] = useState({
    name: '',
    title: '',
    description: '',
    target: '',
    deadline: '',
    image: '',
    category: 'Education',
  });

  const handleFormFieldChange = (fieldName, e) => {
    setForm({ ...form, [fieldName]: e.target.value });
    if (errors[fieldName]) setErrors({ ...errors, [fieldName]: '' });
  };

  const handleSignToS = async () => {
    if (!wallet) return;
    setIsSigning(true);
    try {
      const account = wallet.getAccount ? wallet.getAccount() : null;
      if (!account) throw new Error('Wallet account not found');
      const message = TOS_MESSAGE + address;
      await account.signMessage({ message });
      setTosSigned(true);
    } catch (err) {
      if (!err.message?.includes('rejected')) {
        toast.error('Signing failed: ' + err.message);
      }
    } finally {
      setIsSigning(false);
    }
  };

  const validateForm = () => {
    const newErrors = {};
    if (!form.title.trim()) newErrors.title = 'Title is required';
    if (!form.description.trim()) newErrors.description = 'Description is required';
    if (!form.target) {
      newErrors.target = 'Target amount is required';
    } else if (isNaN(parseFloat(form.target)) || parseFloat(form.target) <= 0) {
      newErrors.target = 'Target must be a valid number greater than 0';
    }
    if (!form.deadline) {
      newErrors.deadline = 'Deadline is required';
    } else if (new Date(form.deadline) <= new Date()) {
      newErrors.deadline = 'Deadline must be in the future';
    }
    if (!form.image.trim()) newErrors.image = 'Image URL is required';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!address) {
      toast.error('Please connect your wallet first');
      return;
    }

    if (!tosSigned) {
      toast.error('Please sign the Terms of Service before submitting');
      return;
    }

    if (!validateForm()) return;

    checkIfImage(form.image, async (exists) => {
      if (exists) {
        setIsLoading(true);
        try {
          await createCampaign({ ...form, target: form.target });
          toast.success('Campaign created successfully!');
          navigate('/');
        } catch (error) {
          console.error('Error creating campaign:', error);
          toast.error('Failed to create campaign: ' + (error.message || 'Unknown error'));
        } finally {
          setIsLoading(false);
        }
      } else {
        toast.error('Please provide a valid image URL');
        setForm({ ...form, image: '' });
        setErrors({ ...errors, image: 'Please provide a valid image URL' });
      }
    });
  };

  return (
    <div className="bg-[#1c1c24] flex justify-center items-center flex-col rounded-[10px] sm:p-10 p-4">
      {isLoading && <Loader />}
      <div className="flex justify-center items-center p-[16px] sm:min-w-[380px] bg-[#3a3a43] rounded-[10px]">
        <h1 className="font-epilogue font-bold sm:text-[25px] text-[18px] leading-[38px] text-white">
          Start a Campaign
        </h1>
      </div>

      <form onSubmit={handleSubmit} className="w-full mt-[65px] flex flex-col gap-[30px]">
        <div className="flex flex-wrap gap-[40px]">
          <FormField
            labelName="Your Name *"
            placeholder="John Doe"
            inputType="text"
            value={form.name}
            handleChange={(e) => handleFormFieldChange('name', e)}
          />
          <FormField
            labelName="Campaign Title *"
            placeholder="Write a title"
            inputType="text"
            value={form.title}
            handleChange={(e) => handleFormFieldChange('title', e)}
          />
          {errors.title && <span className="text-red-500 text-sm">{errors.title}</span>}
        </div>

        <FormField
          labelName="Story *"
          placeholder="Write your story"
          isTextArea
          value={form.description}
          handleChange={(e) => handleFormFieldChange('description', e)}
        />
        {errors.description && <span className="text-red-500 text-sm">{errors.description}</span>}

        <div className="w-full flex justify-start items-center p-4 bg-[#8c6dfd] h-[120px] rounded-[10px]">
          <img src={money} alt="money" className="w-[40px] h-[40px] object-contain" />
          <h4 className="font-epilogue font-bold text-[25px] text-white ml-[20px]">
            You will get 100% of the raised amount
          </h4>
        </div>

        <div className="flex flex-wrap gap-[40px]">
          <FormField
            labelName="Goal *"
            placeholder="ETH 0.50"
            inputType="number"
            value={form.target}
            handleChange={(e) => handleFormFieldChange('target', e)}
          />
          {errors.target && <span className="text-red-500 text-sm">{errors.target}</span>}

          <FormField
            labelName="End Date *"
            placeholder="End Date"
            inputType="date"
            value={form.deadline}
            handleChange={(e) => handleFormFieldChange('deadline', e)}
          />
          {errors.deadline && <span className="text-red-500 text-sm">{errors.deadline}</span>}
        </div>

        <FormField
          labelName="Campaign image *"
          placeholder="Place image URL of your campaign"
          inputType="url"
          value={form.image}
          handleChange={(e) => handleFormFieldChange('image', e)}
        />
        {errors.image && <span className="text-red-500 text-sm">{errors.image}</span>}

        {/* ── Category ──────────────────────────────────────────────────────── */}
        <div className="flex flex-col gap-2">
          <label className="font-epilogue font-medium text-[14px] leading-[22px] text-[#808191]">
            Category *
          </label>
          <select
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
            className="py-[15px] sm:px-[25px] px-[15px] outline-none border-[1px] border-[#3a3a43] bg-[#1c1c24] font-epilogue text-white text-[14px] rounded-[10px] cursor-pointer"
          >
            {['Education', 'Medical', 'Technology', 'Community', 'Creative', 'Environment', 'Other'].map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        </div>

        {/* ── Terms of Service ──────────────────────────────────────────────── */}
        <div className="flex flex-col gap-4 p-4 bg-[#13131a] rounded-[10px]">
          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={tosChecked}
              onChange={(e) => {
                setTosChecked(e.target.checked);
                if (!e.target.checked) setTosSigned(false);
              }}
              className="mt-1 w-4 h-4 accent-[#1dc071] cursor-pointer"
            />
            <span className="font-epilogue font-normal text-[14px] text-[#808191] leading-[22px]">
              I have read and agree to FundCrypto's terms: campaigns must be legitimate
              and funds must be used as described. I understand that fraudulent campaigns
              may be removed by the admin.
            </span>
          </label>

          {tosChecked && !tosSigned && (
            <CustomButton
              btnType="button"
              title={isSigning ? 'Waiting for signature...' : 'Sign Terms with Wallet'}
              styles={`bg-[#8c6dfd] ${isSigning ? 'opacity-60 cursor-not-allowed' : ''}`}
              handleClick={handleSignToS}
            />
          )}

          {tosSigned && (
            <div className="flex items-center gap-2">
              <span className="text-[#1dc071] text-[18px]">✓</span>
              <p className="font-epilogue font-normal text-[14px] text-[#1dc071]">
                Terms signed with your wallet
              </p>
            </div>
          )}
        </div>

        <div className="flex justify-center items-center mt-[40px]">
          <CustomButton
            btnType="submit"
            title="Submit new campaign"
            styles={`bg-[#1dc071] ${!tosSigned ? 'opacity-50 cursor-not-allowed' : ''}`}
          />
        </div>
      </form>
    </div>
  );
};

export default CreateCampaign;
